import { randomUUID } from "node:crypto";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
  ContainerBuilder,
  EmbedBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
  ModalBuilder,
  PermissionFlagsBits,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";

const SESSION_TIMEOUT = 30 * 60 * 1000;
const sessions = new Map();
const EPHEMERAL = MessageFlags.Ephemeral;
const V2_FLAGS = MessageFlags.IsComponentsV2;

function expireSession(id) {
  const session = sessions.get(id);
  if (session?.timer) clearTimeout(session.timer);
  sessions.delete(id);
}

function refreshSessionTimeout(session) {
  clearTimeout(session.timer);
  session.timer = setTimeout(() => expireSession(session.id), SESSION_TIMEOUT);
  session.timer.unref?.();
}

function controlId(session, action) {
  return `embed-builder:${session.id}:${action}`;
}

function button(session, action, label, style = ButtonStyle.Secondary, emoji) {
  const builder = new ButtonBuilder()
    .setCustomId(controlId(session, action))
    .setStyle(style);
  if (label) builder.setLabel(label);
  if (emoji) builder.setEmoji({ name: emoji });
  return builder;
}

function buttonRow(...buttons) {
  return new ActionRowBuilder().addComponents(buttons);
}

function divider() {
  return new SeparatorBuilder()
    .setDivider(true)
    .setSpacing(SeparatorSpacingSize.Small);
}

function panel(session, title, ...components) {
  const container = new ContainerBuilder()
    .setAccentColor(0x3498db)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${title}`))
        .setButtonAccessory(
          button(session, "visual:settings", "", ButtonStyle.Secondary, "⚙️")
            .setDisabled(true),
        ),
    )
    .addSeparatorComponents(divider());
  appendComponents(container, components);
  return container;
}

function appendComponents(container, components) {
  for (const component of components) {
    if (component instanceof TextDisplayBuilder) {
      container.addTextDisplayComponents(component);
    } else if (component instanceof SectionBuilder) {
      container.addSectionComponents(component);
    } else if (component instanceof SeparatorBuilder) {
      container.addSeparatorComponents(component);
    } else if (component instanceof MediaGalleryBuilder) {
      container.addMediaGalleryComponents(component);
    } else if (component instanceof ActionRowBuilder) {
      container.addActionRowComponents(component);
    } else {
      throw new TypeError("Composant de panneau non pris en charge.");
    }
  }
  return container;
}

function editSection(session, label, value, action) {
  return new SectionBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`**${label}**\n${value}`),
    )
    .setButtonAccessory(
      new ButtonBuilder()
        .setCustomId(controlId(session, action))
        .setStyle(ButtonStyle.Secondary)
        .setEmoji({ name: "✏️" }),
    );
}

function actionSection(session, label, value, action, emoji) {
  return new SectionBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`**${label}**\n${value}`),
    )
    .setButtonAccessory(button(session, action, "", ButtonStyle.Secondary, emoji));
}

function shorten(value, max = 900) {
  const text = value || "Aucun";
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function formatUrl(url) {
  return url ? shorten(url, 80) : "Aucune image";
}

function channelTypeAllowed(channel) {
  return (
    channel &&
    channel.guildId &&
    typeof channel.send === "function" &&
    [ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(channel.type)
  );
}

function typeControls(session) {
  return [
    new TextDisplayBuilder().setContent("**Type de message**"),
    buttonRow(
      button(
        session,
        "mode:embed",
        "Embed",
        session.mode === "embed" ? ButtonStyle.Primary : ButtonStyle.Secondary,
      ),
      button(
        session,
        "mode:container",
        "Container",
        session.mode === "container" ? ButtonStyle.Primary : ButtonStyle.Secondary,
      ),
      button(session, "visual:edit-mode", "", ButtonStyle.Secondary, "✏️")
        .setDisabled(true),
    ),
  ];
}

function navigationRow(session, actionPrefix, page, pageCount) {
  return buttonRow(
    button(session, `${actionPrefix}:${Math.max(0, page - 1)}`, "", ButtonStyle.Primary, "◀️")
      .setDisabled(page === 0),
    button(session, "visual:page", `${page + 1} / ${pageCount}`)
      .setDisabled(true),
    button(session, `${actionPrefix}:${Math.min(pageCount - 1, page + 1)}`, "", ButtonStyle.Primary, "▶️")
      .setDisabled(page === pageCount - 1),
    button(session, "preview", "Aperçu", ButtonStyle.Secondary, "👁️"),
    button(session, "publish", "Publier", ButtonStyle.Success),
  );
}

function buildModePanel(session) {
  return panel(
    session,
    "Paramètre du message",
    new TextDisplayBuilder().setContent("**Type de message**"),
    buttonRow(
      button(session, "mode:embed", "Embed", ButtonStyle.Secondary),
      button(session, "mode:container", "Container", ButtonStyle.Secondary),
      button(session, "visual:edit-mode", "", ButtonStyle.Secondary, "✏️")
        .setDisabled(true),
    ),
  );
}

function buildEmbedPanel(session) {
  const state = session.embed;
  const page = state.page;
  const parts = [...typeControls(session)];

  if (page === 0) {
    parts.push(
      editSection(session, "Titre", shorten(state.title || "Aucun titre"), "edit:title"),
      editSection(
        session,
        "Description",
        shorten(state.description || "Aucune description"),
        "edit:description",
      ),
      divider(),
    );
  } else if (page === 1) {
    parts.push(
      editSection(session, "Couleur", state.color, "edit:color"),
      editSection(
        session,
        "Auteur",
        shorten(state.author.name || "Aucun auteur"),
        "edit:author",
      ),
      editSection(session, "Thumbnail", formatUrl(state.thumbnail), "edit:thumbnail"),
      editSection(session, "Image", formatUrl(state.image), "edit:image"),
      divider(),
    );
  } else if (page === 2) {
    const field = state.fields[state.fieldIndex];
    parts.push(
      editSection(
        session,
        "Footer",
        shorten(state.footer.text || "Aucun footer"),
        "edit:footer",
      ),
      editSection(
        session,
        "Timestamp",
        state.timestamp ? "Activé" : "Désactivé",
        "toggle:timestamp",
      ),
      actionSection(
        session,
        "Fields",
        field
          ? `${shorten(field.name, 100)} · ${shorten(field.value, 150)} · Inline : ${field.inline ? "Oui" : "Non"}`
          : "Aucun field",
        field ? "field:edit" : "field:add",
        field ? "✏️" : "＋",
      ),
    );
    if (field) {
      parts.push(
        buttonRow(
          button(session, "field:delete", "", ButtonStyle.Danger, "🗑️"),
          button(session, "field:previous", "", ButtonStyle.Secondary, "◀️")
            .setDisabled(state.fieldIndex === 0),
          button(session, "field:next", "", ButtonStyle.Secondary, "▶️")
            .setDisabled(state.fieldIndex === state.fields.length - 1),
          button(session, "field:add", "", ButtonStyle.Success, "＋"),
        ),
      );
    }
  } else {
    parts.push(
      new TextDisplayBuilder().setContent(
        `**Salon**\n${state.channelId ? `#${session.guild.channels.cache.get(state.channelId)?.name ?? "salon sélectionné"}` : "Aucun salon sélectionné"}`,
      ),
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId(controlId(session, "channel:select"))
          .setPlaceholder(
            state.channelId
              ? `Salon : #${session.guild.channels.cache.get(state.channelId)?.name ?? "sélectionné"}`
              : "Choisir un salon",
          )
          .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
    );
  }

  const container = panel(
    session,
    "Paramètre de l'embed",
    ...parts,
  );
  container.addActionRowComponents(
    navigationRow(session, "embed:page", page, 4),
  );
  return container;
}

function componentSummary(item) {
  const labels = {
    text: "Texte",
    separator: "Séparateur",
    section: "Section",
    media: "Média",
    button: "Bouton",
  };
  if (item.type === "separator") return "Séparateur natif";
  if (item.type === "text" || item.type === "section") {
    return shorten(item.text || `Aucun ${labels[item.type].toLowerCase()}`, 400);
  }
  if (item.type === "media") return shorten(item.url || "Aucun média", 400);
  return shorten(item.label ? `${item.label} · ${item.url}` : "Aucun bouton", 400);
}

function buildContainerPanel(session) {
  const state = session.container;
  const pageCount = 1 + Math.max(1, Math.ceil(state.items.length / 2));
  state.page = Math.max(0, Math.min(state.page, pageCount - 1));
  const page = state.page;
  const parts = [...typeControls(session)];

  if (page === 0) {
    parts.push(editSection(session, "Couleur", state.color, "edit:container-color"));
    parts.push(
      new TextDisplayBuilder().setContent(
        `**Salon**\n${session.embed.channelId ? `#${session.guild.channels.cache.get(session.embed.channelId)?.name ?? "salon sélectionné"}` : "Aucun salon sélectionné"}`,
      ),
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId(controlId(session, "channel:select"))
          .setPlaceholder(
            session.embed.channelId
              ? `Salon : #${session.guild.channels.cache.get(session.embed.channelId)?.name ?? "sélectionné"}`
              : "Choisir un salon",
          )
          .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
    );
  } else {
    const firstItem = (page - 1) * 2;
    const items = state.items.slice(firstItem, firstItem + 2);
    for (const [offset, item] of items.entries()) {
      const index = firstItem + offset;
      const label = {
        text: "Texte",
        separator: "Séparateur",
        section: "Section",
        media: "Média",
        button: "Boutons",
      }[item.type];
      parts.push(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              `**${label}**\n${componentSummary(item)}`,
            ),
          )
          .setButtonAccessory(
            item.type === "separator"
              ? button(session, `visual:separator:${index}`, "", ButtonStyle.Secondary, "✏️")
                  .setDisabled(true)
              : button(session, `container:edit:${index}`, "", ButtonStyle.Secondary, "✏️"),
          ),
        buttonRow(
          button(session, `container:delete:${index}`, "", ButtonStyle.Danger, "🗑️"),
          button(session, `container:up:${index}`, "", ButtonStyle.Secondary, "⬆️")
            .setDisabled(index === 0),
          button(session, `container:down:${index}`, "", ButtonStyle.Secondary, "⬇️")
            .setDisabled(index === state.items.length - 1),
        ),
      );
    }
    parts.push(
      buttonRow(
        button(session, "container:add", "Ajouter", ButtonStyle.Secondary, "＋")
          .setDisabled(state.items.length >= 10),
      ),
    );
  }

  const container = panel(
    session,
    "Paramètre du container",
    ...parts,
  );
  container.addActionRowComponents(
    navigationRow(session, "container:page", page, pageCount),
  );
  return container;
}

function buildComponents(session) {
  if (session.mode === "embed") return buildEmbedPanel(session);
  if (session.mode === "container") return buildContainerPanel(session);
  return buildModePanel(session);
}

async function updatePanel(interaction, session) {
  const options = {
    components: [buildComponents(session)],
    allowedMentions: { parse: [] },
  };
  if (interaction.isModalSubmit?.()) {
    if (interaction.isFromMessage()) {
      await interaction.update(options);
      return;
    }
    await interaction.reply({
      content: "Modifications enregistrées, mais le panneau n'est plus disponible.",
      flags: EPHEMERAL,
    });
    return;
  }
  await interaction.update(options);
}

function textInput(customId, label, value, { paragraph = false, maxLength = 4000, required = false } = {}) {
  const input = new TextInputBuilder()
    .setCustomId(customId)
    .setLabel(label)
    .setStyle(paragraph ? TextInputStyle.Paragraph : TextInputStyle.Short)
    .setRequired(required)
    .setMaxLength(maxLength);
  if (value !== undefined && value !== null && String(value).length) {
    input.setValue(String(value).slice(0, maxLength));
  }
  return new ActionRowBuilder().addComponents(input);
}

function showModal(interaction, session, title, kind, inputs) {
  const modal = new ModalBuilder()
    .setCustomId(controlId(session, `modal:${kind}`))
    .setTitle(title);
  for (const input of inputs) modal.addActionRowComponents(input);
  return interaction.showModal(modal);
}

function openEmbedModal(interaction, session, field) {
  const state = session.embed;
  const modal = {
    title: {
      title: "Modifier le titre",
      kind: "title",
      inputs: [textInput("value", "Titre", state.title, { maxLength: 256 })],
    },
    description: {
      title: "Modifier la description",
      kind: "description",
      inputs: [textInput("value", "Description", state.description, { paragraph: true, maxLength: 4000 })],
    },
    color: {
      title: "Modifier la couleur",
      kind: "color",
      inputs: [textInput("value", "Couleur HEX (#RRGGBB)", state.color, { maxLength: 7, required: true })],
    },
    author: {
      title: "Modifier l'auteur",
      kind: "author",
      inputs: [
        textInput("name", "Nom", state.author.name, { maxLength: 256 }),
        textInput("url", "URL (facultatif)", state.author.url, { maxLength: 2048 }),
        textInput("icon", "URL de l'icône (facultatif)", state.author.icon, { maxLength: 2048 }),
      ],
    },
    thumbnail: {
      title: "Modifier le thumbnail",
      kind: "thumbnail",
      inputs: [textInput("value", "URL de l'image", state.thumbnail, { maxLength: 2048 })],
    },
    image: {
      title: "Modifier l'image",
      kind: "image",
      inputs: [textInput("value", "URL de l'image", state.image, { maxLength: 2048 })],
    },
    footer: {
      title: "Modifier le footer",
      kind: "footer",
      inputs: [
        textInput("text", "Texte", state.footer.text, { maxLength: 2048 }),
        textInput("icon", "URL de l'icône (facultatif)", state.footer.icon, { maxLength: 2048 }),
      ],
    },
  }[field];
  if (modal) return showModal(interaction, session, modal.title, modal.kind, modal.inputs);

  if (field === "toggle:timestamp") {
    state.timestamp = !state.timestamp;
    return updatePanel(interaction, session);
  }
}

function openFieldModal(interaction, session, field = null) {
  session.pendingFieldIndex = field ? session.embed.fields.indexOf(field) : -1;
  return showModal(interaction, session, field ? "Modifier le field" : "Ajouter un field", "embed-field", [
    textInput("name", "Nom", field?.name, { maxLength: 256, required: true }),
    textInput("value", "Valeur", field?.value, { paragraph: true, maxLength: 1024, required: true }),
    textInput("inline", "Inline : oui ou non", field ? String(field.inline) : "false", { maxLength: 5 }),
  ]);
}

function openContainerItemModal(interaction, session, item = null, type = null) {
  const selectedType = item?.type ?? type;
  if (selectedType === "text" || selectedType === "section") {
    const rows = [
      textInput("text", selectedType === "section" ? "Texte de la section" : "Texte", item?.text, {
        paragraph: true,
        maxLength: 4000,
        required: true,
      }),
    ];
    if (selectedType === "section") {
      rows.push(textInput("url", "URL du bouton", item?.url, { maxLength: 2048, required: true }));
    }
    return showModal(interaction, session, selectedType === "section" ? "Configurer la section" : "Configurer le texte", "container-item", rows);
  }
  if (selectedType === "media") {
    return showModal(interaction, session, "Configurer l'image", "container-item", [
      textInput("url", "URL de l'image", item?.url, { maxLength: 2048, required: true }),
    ]);
  }
  if (selectedType === "button") {
    return showModal(interaction, session, "Configurer le bouton", "container-item", [
      textInput("label", "Texte du bouton", item?.label, { maxLength: 80, required: true }),
      textInput("url", "URL du lien", item?.url, { maxLength: 2048, required: true }),
    ]);
  }
}

function validWebUrl(value, optional = false) {
  if (!value && optional) return true;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
}

function validateEmbedData(state) {
  if (
    !state.title &&
    !state.description &&
    !state.fields.length &&
    !state.author.name &&
    !state.thumbnail &&
    !state.image &&
    !state.footer.text
  ) {
    return "Ajoutez au moins un titre, une description ou un field.";
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(state.color)) {
    return "La couleur doit respecter le format #RRGGBB.";
  }
  if (state.fields.length > 25) return "Un embed ne peut pas contenir plus de 25 fields.";
  for (const [label, url] of [
    ["URL de l'auteur", state.author.url],
    ["Icône de l'auteur", state.author.icon],
    ["Thumbnail", state.thumbnail],
    ["Image", state.image],
    ["Icône du footer", state.footer.icon],
  ]) {
    if (!validWebUrl(url, true)) return `${label} doit être une URL HTTP ou HTTPS valide.`;
  }
  let embed;
  try {
    embed = createEmbed(state);
    const data = embed.toJSON();
    const total =
      (data.title?.length ?? 0) +
      (data.description?.length ?? 0) +
      (data.author?.name?.length ?? 0) +
      (data.footer?.text?.length ?? 0) +
      (data.fields ?? []).reduce((sum, field) => sum + field.name.length + field.value.length, 0);
    if (total > 6000) return "Le contenu total de l'embed dépasse la limite Discord de 6000 caractères.";
  } catch (error) {
    return `Les paramètres de l'embed sont invalides : ${error.message}`;
  }
  return null;
}

function createEmbed(state) {
  const embed = new EmbedBuilder().setColor(state.color);
  if (state.title) embed.setTitle(state.title);
  if (state.description) embed.setDescription(state.description);
  if (state.author.name) {
    embed.setAuthor({
      name: state.author.name,
      ...(state.author.url ? { url: state.author.url } : {}),
      ...(state.author.icon ? { iconURL: state.author.icon } : {}),
    });
  }
  if (state.thumbnail) embed.setThumbnail(state.thumbnail);
  if (state.image) embed.setImage(state.image);
  if (state.footer.text) {
    embed.setFooter({
      text: state.footer.text,
      ...(state.footer.icon ? { iconURL: state.footer.icon } : {}),
    });
  }
  if (state.timestamp) embed.setTimestamp();
  if (state.fields.length) embed.addFields(state.fields);
  return embed;
}

function createContainerItem(item) {
  switch (item.type) {
    case "text":
      return new TextDisplayBuilder().setContent(item.text);
    case "separator":
      return divider();
    case "section":
      return new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(item.text))
        .setButtonAccessory(
          new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel("Ouvrir").setURL(item.url),
        );
    case "media":
      return new MediaGalleryBuilder().addItems(
        new MediaGalleryItemBuilder().setURL(item.url),
      );
    case "button":
      return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(item.label).setURL(item.url),
      );
    default:
      throw new Error("Type de composant container inconnu.");
  }
}

function createContainer(state) {
  if (state.items.length > 10) {
    throw new Error("Un container Discord peut contenir au maximum 10 composants.");
  }
  if (state.items.length === 0) {
    throw new Error("Ajoutez au moins un composant avant de prévisualiser ou publier.");
  }
  const container = new ContainerBuilder();
  if (state.color) {
    if (!/^#[0-9a-fA-F]{6}$/.test(state.color)) {
      throw new Error("La couleur du container doit respecter le format #RRGGBB.");
    }
    container.setAccentColor(Number.parseInt(state.color.slice(1), 16));
  }
  appendComponents(container, state.items.map(createContainerItem));
  container.toJSON();
  return container;
}

async function getDestination(session) {
  if (!session.embed.channelId) {
    return { error: "Sélectionnez un salon avant de publier." };
  }
  let channel;
  try {
    channel = await session.guild.channels.fetch(session.embed.channelId);
  } catch {
    return { error: "Le salon sélectionné est introuvable ou inaccessible." };
  }
  if (!channelTypeAllowed(channel)) {
    return { error: "Le salon sélectionné est introuvable ou n'est pas un salon textuel compatible." };
  }
  const botMember = session.guild.members.me;
  if (!botMember) return { error: "Impossible de vérifier les permissions du bot dans ce serveur." };
  const permissions = channel.permissionsFor(botMember);
  const needed = [
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.SendMessages,
    ...(session.mode === "embed" ? [PermissionFlagsBits.EmbedLinks] : []),
  ];
  if (!permissions?.has(needed)) {
    return { error: "Le bot n'a pas les permissions requises pour publier dans ce salon." };
  }
  return { channel };
}

async function preview(interaction, session) {
  if (session.mode === "embed") {
    const error = validateEmbedData(session.embed);
    if (error) return interaction.reply({ content: error, flags: EPHEMERAL });
    return interaction.reply({
      embeds: [createEmbed(session.embed)],
      flags: EPHEMERAL,
      allowedMentions: { parse: [] },
    });
  }
  try {
    const container = createContainer(session.container);
    return interaction.reply({
      components: [container],
      flags: V2_FLAGS | EPHEMERAL,
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    return interaction.reply({ content: error.message, flags: EPHEMERAL });
  }
}

async function publish(interaction, session) {
  await interaction.deferReply({ flags: EPHEMERAL });
  try {
    const destination = await getDestination(session);
    if (destination.error) {
      return interaction.editReply(destination.error);
    }
    if (session.mode === "embed") {
      const error = validateEmbedData(session.embed);
      if (error) return interaction.editReply(error);
      await destination.channel.send({
        embeds: [createEmbed(session.embed)],
        allowedMentions: { parse: [] },
      });
    } else {
      const container = createContainer(session.container);
      await destination.channel.send({
        components: [container],
        flags: V2_FLAGS,
        allowedMentions: { parse: [] },
      });
    }
    await interaction.editReply(`Message publié dans <#${destination.channel.id}>.`);
  } catch (error) {
    console.error("[EMBED BUILDER] Publication impossible :", error);
    await interaction.editReply(`Impossible de publier : ${error.message}`);
  }
}

function modalValue(interaction, id) {
  return interaction.fields.getTextInputValue(id).trim();
}

async function handleModalSubmit(interaction, session, action) {
  if (action === "title" || action === "description") {
    session.embed[action] = modalValue(interaction, "value");
  } else if (action === "color" || action === "container-color") {
    const value = modalValue(interaction, "value");
    if (!/^#[0-9a-fA-F]{6}$/.test(value)) {
      return interaction.reply({
        content: "Couleur invalide. Utilisez le format #RRGGBB.",
        flags: EPHEMERAL,
      });
    }
    if (action === "color") session.embed.color = value.toUpperCase();
    else session.container.color = value.toUpperCase();
  } else if (action === "author") {
    const author = {
      name: modalValue(interaction, "name"),
      url: modalValue(interaction, "url"),
      icon: modalValue(interaction, "icon"),
    };
    if (author.url && !validWebUrl(author.url)) {
      return interaction.reply({ content: "L'URL de l'auteur doit commencer par HTTP ou HTTPS.", flags: EPHEMERAL });
    }
    if (author.icon && !validWebUrl(author.icon)) {
      return interaction.reply({ content: "L'icône de l'auteur doit être une URL HTTP ou HTTPS.", flags: EPHEMERAL });
    }
    session.embed.author = author;
  } else if (action === "thumbnail" || action === "image") {
    const value = modalValue(interaction, "value");
    if (value && !validWebUrl(value)) {
      return interaction.reply({ content: "L'image doit être une URL HTTP ou HTTPS valide.", flags: EPHEMERAL });
    }
    session.embed[action] = value;
  } else if (action === "footer") {
    const footer = {
      text: modalValue(interaction, "text"),
      icon: modalValue(interaction, "icon"),
    };
    if (footer.icon && !validWebUrl(footer.icon)) {
      return interaction.reply({ content: "L'icône du footer doit être une URL HTTP ou HTTPS.", flags: EPHEMERAL });
    }
    session.embed.footer = footer;
  } else if (action === "embed-field") {
    const name = modalValue(interaction, "name");
    const value = modalValue(interaction, "value");
    const inlineText = modalValue(interaction, "inline").toLowerCase();
    if (!["oui", "non", "true", "false"].includes(inlineText)) {
      return interaction.reply({ content: "Inline doit être oui ou non.", flags: EPHEMERAL });
    }
    if (name.length > 256 || value.length > 1024) {
      return interaction.reply({ content: "Le nom est limité à 256 caractères et la valeur à 1024.", flags: EPHEMERAL });
    }
    const field = { name, value, inline: ["oui", "true"].includes(inlineText) };
    const index = session.pendingFieldIndex;
    if (index >= 0 && index < session.embed.fields.length) {
      session.embed.fields[index] = field;
    } else if (session.embed.fields.length < 25) {
      session.embed.fields.push(field);
      session.embed.fieldIndex = session.embed.fields.length - 1;
    } else {
      return interaction.reply({ content: "Un embed ne peut pas contenir plus de 25 fields.", flags: EPHEMERAL });
    }
    session.pendingFieldIndex = -1;
  } else if (action === "container-item") {
    const item = session.pendingContainerItem ?? {};
    if (item.type === "text" || item.type === "section") {
      item.text = modalValue(interaction, "text");
    }
    if (item.type === "media") item.url = modalValue(interaction, "url");
    if (item.type === "section") item.url = modalValue(interaction, "url");
    if (item.type === "button") {
      item.label = modalValue(interaction, "label");
      item.url = modalValue(interaction, "url");
    }
    if (["media", "section", "button"].includes(item.type) && !validWebUrl(item.url)) {
      return interaction.reply({ content: "L'URL doit être une adresse HTTP ou HTTPS valide.", flags: EPHEMERAL });
    }
    const editIndex = session.pendingContainerIndex;
    if (editIndex >= 0 && editIndex < session.container.items.length) {
      session.container.items[editIndex] = item;
    } else if (session.container.items.length < 10) {
      session.container.items.push(item);
      session.container.page = Math.ceil(session.container.items.length / 2);
    } else {
      return interaction.reply({ content: "Un container Discord peut contenir au maximum 10 composants.", flags: EPHEMERAL });
    }
    session.pendingContainerItem = null;
    session.pendingContainerIndex = -1;
  }
  refreshSessionTimeout(session);
  await updatePanel(interaction, session);
}

function parseCustomId(customId) {
  const [namespace, id, ...actionParts] = customId.split(":");
  if (namespace !== "embed-builder" || !id) return null;
  return { id, action: actionParts.join(":") };
}

function moveItem(array, from, to) {
  if (to < 0 || to >= array.length) return from;
  const [item] = array.splice(from, 1);
  array.splice(to, 0, item);
  return to;
}

export async function handleEmbedBuilderInteraction(interaction) {
  if (!interaction.customId?.startsWith("embed-builder:")) return false;
  const parsed = parseCustomId(interaction.customId);
  const session = parsed && sessions.get(parsed.id);
  if (!session) {
    await interaction.reply({ content: "Cette session du builder a expiré.", flags: EPHEMERAL });
    return true;
  }
  if (
    interaction.user.id !== session.userId ||
    interaction.guildId !== session.guildId ||
    (interaction.message && interaction.message.id !== session.messageId)
  ) {
    await interaction.reply({
      content: "Vous n'êtes pas autorisé à utiliser ce créateur.",
      flags: EPHEMERAL,
    });
    return true;
  }
  refreshSessionTimeout(session);
  const { action } = parsed;

  if (interaction.isModalSubmit()) {
    const modalAction = action.startsWith("modal:") ? action.slice("modal:".length) : null;
    if (modalAction) {
      await handleModalSubmit(interaction, session, modalAction);
    } else {
      await interaction.reply({
        content: "Cette action du builder n'est pas reconnue.",
        flags: EPHEMERAL,
      });
    }
    return true;
  }

  if (interaction.isChannelSelectMenu() && action === "channel:select") {
    const channel = session.guild.channels.cache.get(interaction.values[0]);
    if (!channelTypeAllowed(channel)) {
      await interaction.reply({ content: "Choisissez un salon textuel valide.", flags: EPHEMERAL });
      return true;
    }
    session.embed.channelId = channel.id;
    await updatePanel(interaction, session);
    return true;
  }

  if (interaction.isStringSelectMenu() && action === "container:select-add") {
    const type = interaction.values[0];
    if (type === "separator") {
      if (session.container.items.length >= 10) {
        await interaction.reply({ content: "Un container Discord peut contenir au maximum 10 composants.", flags: EPHEMERAL });
      } else {
        session.container.items.push({ type });
        session.container.page = Math.ceil(session.container.items.length / 2);
        await updatePanel(interaction, session);
      }
    } else {
      session.pendingContainerItem = { type };
      session.pendingContainerIndex = -1;
      await openContainerItemModal(interaction, session, null, type);
    }
    return true;
  }

  if (!interaction.isButton()) {
    await interaction.reply({
      content: "Cette action du builder n'est pas reconnue.",
      flags: EPHEMERAL,
    });
    return true;
  }

  if (action === "mode:select") {
    session.mode = null;
  } else if (action === "mode:embed") {
    session.mode = "embed";
    session.embed.page = 0;
  } else if (action === "mode:container") {
    session.mode = "container";
  } else if (action.startsWith("embed:page:")) {
    const page = Number(action.slice("embed:page:".length));
    if (Number.isInteger(page) && page >= 0 && page < 4) session.embed.page = page;
  } else if (action.startsWith("container:page:")) {
    const page = Number(action.slice("container:page:".length));
    const pageCount = 1 + Math.max(1, Math.ceil(session.container.items.length / 2));
    if (Number.isInteger(page) && page >= 0 && page < pageCount) {
      session.container.page = page;
    }
  } else if (action.startsWith("edit:") && action !== "edit:container-color") {
    await openEmbedModal(interaction, session, action.slice(5));
    return true;
  } else if (action === "toggle:timestamp") {
    session.embed.timestamp = !session.embed.timestamp;
  } else if (action === "field:add") {
    await openFieldModal(interaction, session);
    return true;
  } else if (action === "field:edit") {
    await openFieldModal(interaction, session, session.embed.fields[session.embed.fieldIndex]);
    return true;
  } else if (action === "field:delete") {
    session.embed.fields.splice(session.embed.fieldIndex, 1);
    session.embed.fieldIndex = Math.max(0, Math.min(session.embed.fieldIndex, session.embed.fields.length - 1));
  } else if (action === "field:previous") {
    session.embed.fieldIndex = Math.max(0, session.embed.fieldIndex - 1);
  } else if (action === "field:next") {
    session.embed.fieldIndex = Math.min(session.embed.fields.length - 1, session.embed.fieldIndex + 1);
  } else if (action === "container:add") {
    if (session.container.items.length >= 10) {
      await interaction.reply({
        content: "Un container Discord peut contenir au maximum 10 composants.",
        flags: EPHEMERAL,
      });
      return true;
    }
    const menu = panel(
      session,
      "Ajouter un composant",
      new TextDisplayBuilder().setContent("Choisissez un composant à ajouter."),
    );
    menu.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(controlId(session, "container:select-add"))
          .setPlaceholder("Choisir un composant")
          .addOptions(
            new StringSelectMenuOptionBuilder().setLabel("Texte").setValue("text"),
            new StringSelectMenuOptionBuilder().setLabel("Séparateur").setValue("separator"),
            new StringSelectMenuOptionBuilder().setLabel("Section").setValue("section"),
            new StringSelectMenuOptionBuilder().setLabel("Média").setValue("media"),
            new StringSelectMenuOptionBuilder().setLabel("Bouton").setValue("button"),
          ),
      ),
    );
    menu.addActionRowComponents(buttonRow(button(session, "mode:container", "Retour")));
    await interaction.update({
      components: [menu],
      allowedMentions: { parse: [] },
    });
    return true;
  } else if (action.startsWith("container:edit:")) {
    const index = Number(action.slice("container:edit:".length));
    const item = session.container.items[index];
    if (item && item.type !== "separator") {
      session.pendingContainerItem = { ...item };
      session.pendingContainerIndex = index;
      await openContainerItemModal(interaction, session, item);
      return true;
    }
  } else if (action.startsWith("container:delete:")) {
    const index = Number(action.slice("container:delete:".length));
    if (Number.isInteger(index) && index >= 0 && index < session.container.items.length) {
      session.container.items.splice(index, 1);
      session.container.page = Math.min(
        session.container.page,
        Math.max(1, Math.ceil(session.container.items.length / 2)),
      );
    }
  } else if (action.startsWith("container:up:")) {
    const index = Number(action.slice("container:up:".length));
    if (Number.isInteger(index) && index > 0 && index < session.container.items.length) {
      moveItem(session.container.items, index, index - 1);
      session.container.page = Math.ceil(index / 2);
    }
  } else if (action.startsWith("container:down:")) {
    const index = Number(action.slice("container:down:".length));
    if (Number.isInteger(index) && index >= 0 && index < session.container.items.length - 1) {
      moveItem(session.container.items, index, index + 1);
      session.container.page = Math.ceil((index + 2) / 2);
    }
  } else if (action === "edit:container-color") {
    return showModal(interaction, session, "Couleur du container", "container-color", [
      textInput("value", "Couleur HEX (#RRGGBB)", session.container.color, { maxLength: 7, required: true }),
    ]);
  } else if (action === "preview") {
    await preview(interaction, session);
    return true;
  } else if (action === "publish") {
    await publish(interaction, session);
    return true;
  }

  await updatePanel(interaction, session);
  return true;
}

export async function startEmbedBuilder(message) {
  const id = randomUUID().replaceAll("-", "").slice(0, 16);
  const session = {
    id,
    userId: message.author.id,
    guildId: message.guild.id,
    guild: message.guild,
    messageId: null,
    mode: null,
    timer: null,
    embed: {
      page: 0,
      fieldIndex: 0,
      pendingFieldIndex: -1,
      title: "",
      description: "",
      color: "#27272F",
      author: { name: "", url: "", icon: "" },
      thumbnail: "",
      image: "",
      footer: { text: "", icon: "" },
      timestamp: false,
      fields: [],
      channelId: null,
    },
    container: {
      color: "#3498DB",
      items: [],
      page: 0,
    },
    pendingContainerItem: null,
    pendingContainerIndex: -1,
  };

  const sent = await message.reply({
    components: [buildModePanel(session)],
    flags: V2_FLAGS,
    allowedMentions: { parse: [] },
  });
  session.messageId = sent.id;
  sessions.set(id, session);
  refreshSessionTimeout(session);
  return sent;
}
