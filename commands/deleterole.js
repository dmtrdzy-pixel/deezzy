import { PermissionFlagsBits } from "discord.js";
import {
  canManageRole,
  createPrefixCommand,
  requireMentionedRole,
  requirePermissions,
} from "../lib/prefix-command-utils.js";

export default createPrefixCommand("deleterole", async (message) => {
  if (!await requirePermissions(message, PermissionFlagsBits.ManageRoles)) return;
  const role = await requireMentionedRole(message);
  if (!role || !await canManageRole(message, role)) return;
  const name = role.name;
  await role.delete(`Supprimé par ${message.author.tag}`);
  return message.reply(`✅ Le rôle **${name}** a été supprimé.`);
});
