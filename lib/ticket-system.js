import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
} from "discord.js";
import { TICKET_ACCESS_ROLE_IDS } from "../config.js";

const TICKET_OWNER_TOPIC_PREFIX = "ticket-owner:";
const TICKET_MEMBER_PERMISSIONS = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.EmbedLinks,
];

function buildTicketControls({ claimedBy = null } = {}) {
  const claimLabel = claimedBy ? `🔔 Claimé par ${claimedBy}` : "🔔 Claim";

  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("ticket_close")
      .setLabel("🔒 Fermer")
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId("ticket_claim")
      .setLabel(claimLabel)
      .setStyle(ButtonStyle.Success)
      .setDisabled(Boolean(claimedBy)),
  );
}

function normalizeChannelUsername(username) {
  const normalized = username
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[-_]+|[-_]+$/g, "")
    .slice(0, 80);

  return normalized || "membre";
}

function buildTicketEmbed(member, createdAt) {
  const timestamp = Math.floor(createdAt.getTime() / 1000);

  return new EmbedBuilder()
    .setTitle(`Ticket ouvert par ${member.user.username}`)
    .setDescription(
      "Merci d'avoir contacté le support\nDécrivez votre problème puis attendez de recevoir une réponse.",
    )
    .setColor("#0A0A0A")
    .addFields({
      name: "Date de création",
      value: `<t:${timestamp}:F> (<t:${timestamp}:R>)`,
    });
}

function hasTicketAccess(member) {
  return TICKET_ACCESS_ROLE_IDS.some((roleId) =>
    member.roles.cache.has(roleId),
  );
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderTranscriptMessage(message) {
  const author = message.author;
  const displayName =
    message.member?.displayName ?? author.globalName ?? author.username;
  const timestamp = new Date(message.createdTimestamp).toLocaleString("fr-FR", {
    dateStyle: "full",
    timeStyle: "medium",
    timeZone: "Europe/Paris",
  });
  const content = message.content
    ? `<pre class="content">${escapeHtml(message.content)}</pre>`
    : "";
  const embeds = message.embeds
    .map((embed) => {
      const data = embed.toJSON();
      const parts = [
        data.title ? `<strong>${escapeHtml(data.title)}</strong>` : "",
        data.description ? `<p>${escapeHtml(data.description)}</p>` : "",
        ...(data.fields ?? []).map(
          (field) =>
            `<p><strong>${escapeHtml(field.name)}</strong><br>${escapeHtml(field.value)}</p>`,
        ),
      ].filter(Boolean);

      return parts.length
        ? `<div class="embed">${parts.join("")}</div>`
        : "";
    })
    .join("");
  const attachments = [...message.attachments.values()]
    .map(
      (attachment) =>
        `<li><a href="${escapeHtml(attachment.url)}">${escapeHtml(attachment.name ?? attachment.url)}</a></li>`,
    )
    .join("");
  const attachmentList = attachments
    ? `<ul class="attachments">${attachments}</ul>`
    : "";

  return `<article class="message">
    <header><strong>${escapeHtml(displayName)}</strong> <span>(${escapeHtml(author.username)}${author.bot ? ", bot" : ""})</span>
      <time datetime="${new Date(message.createdTimestamp).toISOString()}">${escapeHtml(timestamp)}</time>
    </header>
    ${content}${embeds}${attachmentList}
  </article>`;
}

async function createTicketTranscript(channel) {
  const messages = [];
  let before;

  while (true) {
    const batch = await channel.messages.fetch({
      limit: 100,
      ...(before ? { before } : {}),
    });
    if (batch.size === 0) break;

    messages.push(...batch.values());
    before = batch.last().id;
  }

  messages.sort(
    (left, right) =>
      left.createdTimestamp - right.createdTimestamp ||
      left.id.localeCompare(right.id),
  );

  const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Transcript - ${escapeHtml(channel.name)}</title>
  <style>
    body { background: #f3f4f6; color: #202124; font: 15px/1.5 sans-serif; margin: 0 auto; max-width: 900px; padding: 24px; }
    h1 { overflow-wrap: anywhere; }
    .message { background: white; border-radius: 8px; margin: 12px 0; padding: 14px 18px; }
    header { color: #555; font-size: 13px; }
    time { display: block; }
    .content { font: inherit; margin: 10px 0; overflow-wrap: anywhere; white-space: pre-wrap; }
    .embed { border-left: 4px solid #5865f2; margin: 10px 0; padding: 4px 12px; }
    .attachments { padding-left: 20px; }
  </style>
</head>
<body>
  <h1>Transcript du ticket ${escapeHtml(channel.name)}</h1>
  <p>${messages.length} message(s), dans l'ordre chronologique.</p>
  ${messages.map(renderTranscriptMessage).join("\n")}
</body>
</html>`;

  return Buffer.from(html, "utf8");
}

function transcriptFilename(channelName) {
  const safeName = channelName
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `${safeName || "ticket"}-transcript.html`;
}

function isTicketChannel(channel) {
  return (
    channel?.type === ChannelType.GuildText &&
    channel.topic?.startsWith(TICKET_OWNER_TOPIC_PREFIX)
  );
}

function ticketOwnerId(channel) {
  const ownerId = channel.topic
    ?.slice(TICKET_OWNER_TOPIC_PREFIX.length)
    .trim();

  return /^\d{17,20}$/.test(ownerId ?? "") ? ownerId : null;
}

async function openTicket(interaction) {
  if (!interaction.inGuild() || !interaction.guild) {
    await interaction.editReply({
      content: "Tu dois être dans un serveur pour ouvrir un ticket.",
    });
    return;
  }

  let createdChannel;
  let stage = "préparation";
  try {
    const guild = interaction.guild;
    stage = "vérification des permissions du bot";
    const botMember = guild.members.me ?? (await guild.members.fetchMe());
    const requiredGuildPermissions = [
      PermissionFlagsBits.ManageChannels,
      PermissionFlagsBits.ManageRoles,
    ];

    if (
      requiredGuildPermissions.some(
        (permission) => !botMember.permissions.has(permission),
      )
    ) {
      throw new Error(
        "Le bot doit avoir les permissions Gérer les salons et Gérer les rôles.",
      );
    }

    stage = "récupération du membre et des rôles autorisés";
    const [member, ...ticketRoles] = await Promise.all([
      guild.members.fetch(interaction.user.id),
      ...TICKET_ACCESS_ROLE_IDS.map((roleId) =>
        guild.roles.cache.get(roleId) ?? guild.roles.fetch(roleId),
      ),
    ]);

    if (ticketRoles.some((role) => !role)) {
      throw new Error(
        "Un des rôles autorisés pour les tickets est introuvable dans ce serveur.",
      );
    }

    const permissionOverwrites = [
      {
        id: guild.roles.everyone.id,
        deny: [PermissionFlagsBits.ViewChannel],
      },
      {
        id: member.id,
        allow: TICKET_MEMBER_PERMISSIONS,
      },
      ...TICKET_ACCESS_ROLE_IDS.map((roleId) => ({
        id: roleId,
        allow: TICKET_MEMBER_PERMISSIONS,
      })),
      {
        id: botMember.id,
        allow: [
          ...TICKET_MEMBER_PERMISSIONS,
          PermissionFlagsBits.ManageChannels,
          PermissionFlagsBits.ManageRoles,
        ],
      },
    ];

    stage = "création du salon privé";
    console.info(
      `[ticket-system][ticket_open] création demandée guild=${guild.id} user=${member.id}`,
    );
    createdChannel = await guild.channels.create({
      name: `⏰・${normalizeChannelUsername(member.user.username)}`,
      type: ChannelType.GuildText,
      topic: `${TICKET_OWNER_TOPIC_PREFIX}${member.id}`,
      permissionOverwrites,
    });
    console.info(
      `[ticket-system][ticket_open] salon créé id=${createdChannel.id} name=${createdChannel.name}`,
    );

    stage = "envoi de l'embed et des boutons";
    const createdAt = new Date(createdChannel.createdTimestamp);
    const openingMessage = await createdChannel.send({
      content: `<@${member.id}>\n<@&1563592234400481481>, <@&1576028387565244436>`,
      embeds: [buildTicketEmbed(member, createdAt)],
      components: [buildTicketControls()],
    });
    stage = "épinglage du message d'ouverture";
    await openingMessage.pin();
    console.info(
      `[ticket-system][ticket_open] message d'ouverture envoyé et épinglé channel=${createdChannel.id}`,
    );

    stage = "réponse finale à l'interaction";
    await interaction.editReply({
      content: `Ton ticket est ouvert : ${createdChannel}`,
    });
  } catch (error) {
    console.error(
      `[ticket-system][ticket_open] erreur à l'étape "${stage}" :`,
      error,
    );
    await interaction.editReply({
      content: createdChannel
        ? `Le salon ${createdChannel} a été créé, mais l'étape "${stage}" a échoué.`
        : "Impossible d'ouvrir le ticket. Vérifie les rôles et les permissions Gérer les salons / Gérer les rôles du bot.",
    }).catch((replyError) => {
      console.error(
        "[ticket-system][ticket_open] impossible de mettre à jour la réponse :",
        replyError,
      );
    });
  }
}

async function claimTicket(interaction) {
  if (!isTicketChannel(interaction.channel)) {
    await interaction.editReply({
      content: "Ce bouton peut uniquement être utilisé dans un ticket.",
    });
    return;
  }

  let stage = "récupération du membre";
  try {
    const member = await interaction.guild.members.fetch(interaction.user.id);
    if (ticketOwnerId(interaction.channel) === member.id) {
      await interaction.editReply("Vous ne pouvez pas vous auto-claim.");
      return;
    }
    if (!hasTicketAccess(member)) {
      await interaction.editReply(
        "Vous n'avez pas les permissions pour claim ce ticket.",
      );
      return;
    }

    stage = "envoi de l'embed de prise en charge";
    await interaction.channel.send({
      embeds: [
        new EmbedBuilder()
          .setDescription(
            `Le ticket est maintenant pris en charge par @${member.user.username}`,
          )
          .setColor("#57F287"),
      ],
    });
    stage = "renommage du salon";
    if (interaction.channel.name.startsWith("⏰")) {
      await interaction.channel.setName(
        interaction.channel.name.replace(/^⏰/, "🟢"),
      );
    }
    stage = "mise à jour du bouton Claim";
    await interaction.message.edit({
      components: [
        buildTicketControls({
          claimedBy: member.displayName,
        }),
      ],
    });
    console.info(
      `[ticket-system][ticket_claim] ticket=${interaction.channel.id} claimedBy=${member.id}`,
    );
    await interaction.editReply("Ticket pris en charge.");
  } catch (error) {
    console.error(
      `[ticket-system][ticket_claim] erreur à l'étape "${stage}" :`,
      error,
    );
    await interaction.editReply(
      "Impossible de mettre à jour la prise en charge du ticket.",
    ).catch(console.error);
  }
}

async function closeTicket(interaction) {
  if (!isTicketChannel(interaction.channel)) {
    await interaction.editReply({
      content: "Ce bouton peut uniquement être utilisé dans un ticket.",
    });
    return;
  }

  let stage = "vérification du membre autorisé";
  try {
    const member = await interaction.guild.members.fetch(interaction.user.id);
    if (!hasTicketAccess(member)) {
      await interaction.editReply(
        "Vous n'avez pas les permissions pour fermer le ticket.",
      );
      return;
    }

    const ownerId = ticketOwnerId(interaction.channel);
    if (!ownerId) {
      await interaction.editReply({
        content: "Le créateur de ce ticket n'a pas pu être identifié.",
      });
      return;
    }

    stage = "génération du transcript";
    const transcript = await createTicketTranscript(interaction.channel);
    const attachment = new AttachmentBuilder(transcript, {
      name: transcriptFilename(interaction.channel.name),
    });
    stage = "envoi du transcript au créateur";
    const owner = await interaction.client.users.fetch(ownerId);
    await owner.send({
      embeds: [
        new EmbedBuilder().setDescription(
          `Votre ticket à été fermé, voici le transcript du ticket : \`${interaction.channel.name}\``,
        ),
      ],
      files: [attachment],
    });
    stage = "suppression du salon";
    const channelId = interaction.channel.id;
    await interaction.channel.delete("Ticket fermé après envoi du transcript");
    console.info(
      `[ticket-system][ticket_close] ticket=${channelId} owner=${ownerId} mode=deleted`,
    );
    await interaction.editReply("Ticket fermé et transcript envoyé par MP.");
  } catch (error) {
    console.error(
      `[ticket-system][ticket_close] erreur à l'étape "${stage}" :`,
      error,
    );
    await interaction.editReply(
      "Impossible de fermer le ticket. Vérifie les permissions du bot.",
    ).catch(console.error);
  }
}

export async function handleTicketButtonInteraction(interaction) {
  const handlers = new Map([
    ["ticket_open", openTicket],
    ["ticket_claim", claimTicket],
    ["ticket_close", closeTicket],
  ]);
  const handler = handlers.get(interaction.customId);
  if (!handler) return false;

  console.info(
    `[ticket-system] handler appelé customId=${interaction.customId} user=${interaction.user.id}`,
  );
  let stage = "acquittement de l'interaction";
  try {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    console.info(
      `[ticket-system] interaction acquittée customId=${interaction.customId}`,
    );
    stage = "traitement du bouton";
    await handler(interaction);
  } catch (error) {
    console.error(
      `[ticket-system][${interaction.customId}] erreur à l'étape "${stage}" :`,
      error,
    );
    const content = "Impossible de traiter ce bouton pour le moment.";
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({ content }).catch(console.error);
    } else {
      await interaction
        .reply({ content, flags: MessageFlags.Ephemeral })
        .catch(console.error);
    }
  }

  return true;
}
