import {
  ActionRowBuilder,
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

function buildTicketControls({ claimedBy = null, closed = false } = {}) {
  const claimLabel = claimedBy ? `🔔 Claimé par ${claimedBy}` : "🔔 Claim";

  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("ticket_close")
      .setLabel(closed ? "🔒 Fermé" : "🔒 Fermer")
      .setStyle(ButtonStyle.Danger)
      .setDisabled(closed),
    new ButtonBuilder()
      .setCustomId("ticket_claim")
      .setLabel(claimLabel)
      .setStyle(ButtonStyle.Success)
      .setDisabled(closed || Boolean(claimedBy)),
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

function formatCreationDate(date) {
  const dateText = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Paris",
  }).format(date);
  const timeText = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  }).format(date);
  const relativeTimestamp = Math.floor(date.getTime() / 1000);

  return `${dateText} ${timeText} (<t:${relativeTimestamp}:R>)`;
}

function buildTicketEmbed(member, createdAt) {
  return new EmbedBuilder()
    .setTitle(`Ticket ouvert par ${member.displayName}`)
    .setDescription(
      "Merci d'avoir contacté le support\nDécrivez votre problème puis attendez de recevoir une réponse.",
    )
    .addFields({
      name: "Date de création",
      value: formatCreationDate(createdAt),
    });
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
    await createdChannel.send({
      embeds: [buildTicketEmbed(member, createdAt)],
      components: [buildTicketControls()],
    });
    console.info(
      `[ticket-system][ticket_open] embed et boutons envoyés channel=${createdChannel.id}`,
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
        ? `Le salon ${createdChannel} a été créé, mais le message du ticket n'a pas pu être envoyé.`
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
    await interaction.editReply(
      `Ticket pris en charge par ${member.displayName}.`,
    );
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

  const ownerId = ticketOwnerId(interaction.channel);
  if (!ownerId) {
    await interaction.editReply({
      content: "Le créateur de ce ticket n'a pas pu être identifié.",
    });
    return;
  }

  let stage = "verrouillage du créateur";
  try {
    await interaction.channel.permissionOverwrites.edit(ownerId, {
      SendMessages: false,
      SendMessagesInThreads: false,
      CreatePublicThreads: false,
      CreatePrivateThreads: false,
      AttachFiles: false,
      EmbedLinks: false,
      AddReactions: false,
    });
    stage = "mise à jour des boutons";
    await interaction.message.edit({
      components: [buildTicketControls({ closed: true })],
    });
    console.info(
      `[ticket-system][ticket_close] ticket=${interaction.channel.id} owner=${ownerId} mode=read-only`,
    );
    await interaction.editReply(
      "Le ticket est fermé en lecture seule. Le salon et son historique sont conservés.",
    );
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
