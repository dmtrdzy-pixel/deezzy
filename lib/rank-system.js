import { readFile, rename, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import {
  ChannelType,
  ContainerBuilder,
  MessageFlags,
  TextDisplayBuilder,
} from "discord.js";

import {
  HIERARCHY_CHANNEL_NAME,
  HIERARCHY_MESSAGE_ID,
  HIERARCHY_ROLE_IDS,
  HIERARCHY_ROLES,
  RANK_ERROR_CHANNEL_ID,
  RANK_EXTRA_ROLE_ID,
  RANK_LOG_CHANNEL_ID,
  RANK_PERMISSION_ROLE_IDS,
} from "../config.js";

const allowedRoleIds = new Set(RANK_PERMISSION_ROLE_IDS);
const hierarchyRoleIds = new Set(HIERARCHY_ROLE_IDS);
const rankStatePath = fileURLToPath(
  new URL("../data/rank-state.json", import.meta.url),
);
const operationQueues = new Map();

function createContainer(content) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(content),
  );
}

function isUnknownMessage(error) {
  return error?.code === 10008 || error?.rawError?.code === 10008;
}

function hasPermission(interaction) {
  const memberRoles = interaction.member?.roles;
  const roleIds = Array.isArray(memberRoles)
    ? memberRoles
    : memberRoles?.cache?.keys();

  return roleIds
    ? [...roleIds].some((roleId) => allowedRoleIds.has(roleId))
    : false;
}

async function acknowledgeError(interaction) {
  if (interaction.replied || interaction.deferred) {
    return;
  }

  await interaction.reply({
    content: "❌ Action refusée ou échouée. Consulte le salon d’erreurs.",
    flags: MessageFlags.Ephemeral,
  });
}

async function reportError(interaction, content, error) {
  if (error) {
    console.error("[RANK] Erreur pendant la commande :", error);
  } else {
    console.warn(`[RANK] ${content}`);
  }

  try {
    const channel = await interaction.client.channels.fetch(RANK_ERROR_CHANNEL_ID);
    if (
      !channel?.isTextBased() ||
      typeof channel.send !== "function" ||
      channel.guildId !== interaction.guildId
    ) {
      throw new Error(
        `Le salon d’erreurs ${RANK_ERROR_CHANNEL_ID} est introuvable ou inaccessible.`,
      );
    }

    await channel.send({
      flags: MessageFlags.IsComponentsV2,
      components: [createContainer(`❌ ${content}`)],
    });
  } catch (reportingError) {
    console.error(
      "[RANK] Impossible d’envoyer l’erreur dans son salon :",
      reportingError,
    );
  }

  try {
    await acknowledgeError(interaction);
  } catch (acknowledgementError) {
    console.error(
      "[RANK] Impossible d’accuser réception de la commande :",
      acknowledgementError,
    );
  }
}

async function getHierarchyChannel(guild) {
  const channels = await guild.channels.fetch();
  const matches = [...channels.values()].filter(
    (channel) =>
      channel?.type === ChannelType.GuildText &&
      channel.name === HIERARCHY_CHANNEL_NAME,
  );

  if (matches.length !== 1) {
    throw new Error(
      `Le salon de hiérarchie « ${HIERARCHY_CHANNEL_NAME} » est introuvable ou n’est pas unique.`,
    );
  }

  return matches[0];
}

async function readHierarchyMessageId(guildId) {
  let state;
  try {
    state = JSON.parse(await readFile(rankStatePath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      return HIERARCHY_MESSAGE_ID;
    }
    throw error;
  }

  return state.hierarchyMessageIds?.[guildId] ?? HIERARCHY_MESSAGE_ID;
}

async function saveHierarchyMessageId(guildId, messageId) {
  let state = { hierarchyMessageIds: {} };

  try {
    state = JSON.parse(await readFile(rankStatePath, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }

  state.hierarchyMessageIds ??= {};
  state.hierarchyMessageIds[guildId] = messageId;

  const temporaryPath = `${rankStatePath}.${process.pid}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  await rename(temporaryPath, rankStatePath);
}

function hasHierarchyTitle(message) {
  return message.components.some((component) =>
    (component.components ?? []).some((child) =>
      child.content?.includes("🏆 Hiérarchie du serveur ("),
    ),
  );
}

function buildHierarchyContent(members, timestamp) {
  const sections = HIERARCHY_ROLES.map(({ id }) => {
    const roleMembers = members
      .filter((member) => member.roles.cache.has(id))
      .sort((left, right) =>
        left.displayName.localeCompare(right.displayName, "fr"),
      );

    return [
      `<@&${id}> (${roleMembers.length})`,
      ...roleMembers.map((member) => `* <@${member.id}>`),
    ].join("\n");
  });
  const total = HIERARCHY_ROLES.reduce(
    (count, { id }) =>
      count + members.filter((member) => member.roles.cache.has(id)).length,
    0,
  );

  return [
    `## 🏆 Hiérarchie du serveur (${total})`,
    "---",
    ...sections.flatMap((section) => [section, "---"]),
    `-# Dernière mise à jour : <t:${timestamp}:R>`,
  ].join("\n\n");
}

async function updateHierarchy(guild) {
  const channel = await getHierarchyChannel(guild);
  const messageId = await readHierarchyMessageId(guild.id);
  let message = null;

  try {
    message = await channel.messages.fetch(messageId);
  } catch (error) {
    if (!isUnknownMessage(error)) {
      throw error;
    }
  }

  if (!message) {
    const recentMessages = await channel.messages.fetch({ limit: 100 });
    message = recentMessages.find(
      (candidate) =>
        candidate.author.id === guild.client.user.id &&
        hasHierarchyTitle(candidate),
    );
  }

  const members = await guild.members.fetch();
  const content = buildHierarchyContent(
    [...members.values()],
    Math.floor(Date.now() / 1000),
  );
  const payload = {
    content: null,
    embeds: [],
    flags: MessageFlags.IsComponentsV2,
    components: [createContainer(content)],
  };

  if (message) {
    await message.edit(payload);
    if (message.id !== messageId) {
      await saveHierarchyMessageId(guild.id, message.id);
    }
    return;
  }

  message = await channel.send(payload);
  await saveHierarchyMessageId(guild.id, message.id);
}

async function sendSuccessLog(client, channelId, content, guildId) {
  const channel = await client.channels.fetch(channelId);
  if (
    !channel?.isTextBased() ||
    typeof channel.send !== "function" ||
    channel.guildId !== guildId
  ) {
    throw new Error(`Le salon de journal ${channelId} est introuvable ou inaccessible.`);
  }

  await channel.send({
    flags: MessageFlags.IsComponentsV2,
    components: [createContainer(content)],
  });
}

async function changeRank(interaction, targetUser, action) {
  const guild = interaction.guild;
  const targetMember = await guild.members.fetch(targetUser.id);

  if (action === "rank") {
    const selectedRoleId = interaction.options.getString("role", true);
    if (!hierarchyRoleIds.has(selectedRoleId)) {
      throw new Error("Le grade sélectionné n’appartient pas à la hiérarchie.");
    }

    if (targetMember.roles.cache.has(selectedRoleId)) {
      await reportError(
        interaction,
        `<@${targetMember.id}> possède déjà le rôle <@&${selectedRoleId}>.`,
      );
      return;
    }

    const selectedRole = await guild.roles.fetch(selectedRoleId);
    const extraRole = await guild.roles.fetch(RANK_EXTRA_ROLE_ID);
    if (!selectedRole || !extraRole) {
      throw new Error(
        "Le grade ou le rôle supplémentaire est introuvable dans le serveur.",
      );
    }

    await targetMember.roles.add(
      [selectedRoleId, RANK_EXTRA_ROLE_ID],
      `Rank par ${interaction.user.tag} (${interaction.user.id})`,
    );

    await updateHierarchy(guild);
    const timestamp = Math.floor(Date.now() / 1000);
    await sendSuccessLog(
      interaction.client,
      RANK_LOG_CHANNEL_ID,
      [
        "🟢 ➕ Membre ajouté — Hiérarchie",
        "",
        "---",
        "",
        `> 👤 Membre — <@${targetMember.id}>`,
        `> 🎭 Rôle — <@&${selectedRoleId}>`,
        `> 🕒 Date — <t:${timestamp}:F>`,
      ].join("\n"),
      guild.id,
    );
  } else {
    const rolesToRemove = HIERARCHY_ROLE_IDS.filter((roleId) =>
      targetMember.roles.cache.has(roleId),
    );

    if (rolesToRemove.length === 0) {
      await reportError(
        interaction,
        `<@${targetMember.id}> n’est pas dans la hiérarchie.`,
      );
      return;
    }

    if (targetMember.roles.cache.has(RANK_EXTRA_ROLE_ID)) {
      rolesToRemove.push(RANK_EXTRA_ROLE_ID);
    }

    await targetMember.roles.remove(
      rolesToRemove,
      `Derank par ${interaction.user.tag} (${interaction.user.id})`,
    );

    await updateHierarchy(guild);
    const timestamp = Math.floor(Date.now() / 1000);
    await sendSuccessLog(
      interaction.client,
      RANK_LOG_CHANNEL_ID,
      [
        "🔴 ➖ Membre retiré — Hiérarchie",
        "",
        "---",
        "",
        `👤 Membre — <@${targetMember.id}>`,
        `🎭 Rôle — ${rolesToRemove.map((roleId) => `<@&${roleId}>`).join(", ")}`,
        `🕒 Date — <t:${timestamp}:F>`,
      ].join("\n"),
      guild.id,
    );
  }

  await interaction.reply({
    content:
      action === "rank"
        ? "✅ Membre ajouté à la hiérarchie."
        : "✅ Membre retiré de la hiérarchie.",
    flags: MessageFlags.Ephemeral,
  });
}

async function executeRank(interaction, action) {
  if (!interaction.inGuild()) {
    await reportError(
      interaction,
      "Cette commande doit être utilisée dans le serveur.",
    );
    return;
  }

  if (!hasPermission(interaction)) {
    await reportError(
      interaction,
      `Vous n’avez pas la permission d’utiliser /${action}.`,
    );
    return;
  }

  const targetUser = interaction.options.getUser("membre", true);
  const guild = interaction.guild;
  const previousOperation = operationQueues.get(guild.id) ?? Promise.resolve();
  const currentOperation = previousOperation.then(
    () => changeRank(interaction, targetUser, action),
    () => changeRank(interaction, targetUser, action),
  );
  operationQueues.set(guild.id, currentOperation);

  try {
    await currentOperation;
  } catch (error) {
    await reportError(
      interaction,
      `/${action} n’a pas pu être terminé : ${error.message}`,
      error,
    );
  } finally {
    if (operationQueues.get(guild.id) === currentOperation) {
      operationQueues.delete(guild.id);
    }
  }
}

export async function runRoleChange(interaction, action) {
  if (action !== "rank" && action !== "derank") {
    await reportError(interaction, "Type de changement de rôle invalide.");
    return;
  }

  await executeRank(interaction, action);
}
