import { PermissionFlagsBits } from "discord.js";

export function createPrefixCommand(name, handler) {
  return {
    name,
    async execute(message, args) {
      try {
        return await handler(message, args);
      } catch (error) {
        console.error(`[COMMAND] Erreur dans +${name} :`, error);
        return message.reply("❌ Une erreur est survenue pendant l'exécution de la commande.");
      }
    },
  };
}

export async function requirePermissions(message, userPermissions, botPermissions = userPermissions) {
  if (!message.guild || !message.member) {
    await message.reply("❌ Cette commande doit être utilisée dans un serveur.");
    return false;
  }

  if (!message.member.permissions.has(userPermissions)) {
    await message.reply("❌ Vous n'avez pas les permissions nécessaires pour cette commande.");
    return false;
  }

  const botMember = message.guild.members.me;
  if (!botMember?.permissions.has(botPermissions)) {
    await message.reply("❌ Le bot n'a pas les permissions nécessaires pour cette action.");
    return false;
  }

  return true;
}

export function mentionedMember(message) {
  return message.mentions.members.first() ?? null;
}

export function mentionedRole(message) {
  return message.mentions.roles.first() ?? null;
}

export async function requireMentionedMember(message) {
  const member = mentionedMember(message);
  if (!member) {
    await message.reply("❌ Veuillez mentionner un membre valide.");
  }
  return member;
}

export async function requireMentionedRole(message) {
  const role = mentionedRole(message);
  if (!role) {
    await message.reply("❌ Veuillez mentionner un rôle valide.");
  }
  return role;
}

export async function canManageMember(message, target) {
  const botMember = message.guild.members.me;
  if (target.id === message.guild.ownerId || target.id === message.author.id) {
    await message.reply("❌ Cette cible ne peut pas être modifiée par cette commande.");
    return false;
  }

  if (
    !botMember ||
    botMember.roles.highest.comparePositionTo(target.roles.highest) <= 0
  ) {
    await message.reply("❌ Le rôle le plus élevé du bot doit être au-dessus de celui de la cible.");
    return false;
  }

  if (
    message.author.id !== message.guild.ownerId &&
    message.member.roles.highest.comparePositionTo(target.roles.highest) <= 0
  ) {
    await message.reply("❌ Vous ne pouvez pas gérer un membre dont le rôle est égal ou supérieur au vôtre.");
    return false;
  }

  return true;
}

export async function canManageRole(message, role, { requireAdministrator = false } = {}) {
  const userHasPermission = requireAdministrator
    ? message.member.permissions.has(PermissionFlagsBits.Administrator)
    : message.member.permissions.has(PermissionFlagsBits.ManageRoles);

  if (!userHasPermission) {
    await message.reply(
      requireAdministrator
        ? "❌ Cette commande est réservée aux administrateurs."
        : "❌ Vous avez besoin de la permission Gérer les rôles.",
    );
    return false;
  }

  const botMember = message.guild.members.me;
  if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles)) {
    await message.reply("❌ Le bot a besoin de la permission Gérer les rôles.");
    return false;
  }

  if (
    role.id === message.guild.id ||
    !role.editable ||
    role.position >= botMember.roles.highest.position
  ) {
    await message.reply("❌ Le bot ne peut pas gérer ce rôle en raison de la hiérarchie Discord.");
    return false;
  }

  if (
    message.author.id !== message.guild.ownerId &&
    role.position >= message.member.roles.highest.position
  ) {
    await message.reply("❌ Vous ne pouvez pas gérer un rôle égal ou supérieur au vôtre.");
    return false;
  }

  return true;
}

export function parseDuration(value) {
  const matches = [...value.toLowerCase().matchAll(/(\d+)\s*(s|sec|m|min|h|d|j|w|sem)/g)];
  if (
    !matches.length ||
    matches.map((match) => match[0]).join("").replace(/\s/g, "") !==
      value.toLowerCase().replace(/\s/g, "")
  ) {
    return null;
  }

  const multipliers = {
    s: 1,
    sec: 1,
    m: 60,
    min: 60,
    h: 3600,
    d: 86400,
    j: 86400,
    w: 604800,
    sem: 604800,
  };
  const seconds = matches.reduce(
    (total, match) => total + Number(match[1]) * multipliers[match[2]],
    0,
  );

  return Number.isSafeInteger(seconds) && seconds > 0 && seconds <= 28 * 86400
    ? seconds
    : null;
}
