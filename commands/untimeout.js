import { PermissionFlagsBits } from "discord.js";
import {
  canManageMember,
  createPrefixCommand,
  requireMentionedMember,
  requirePermissions,
} from "../lib/prefix-command-utils.js";

export default createPrefixCommand("untimeout", async (message) => {
  if (!await requirePermissions(
    message,
    PermissionFlagsBits.ModerateMembers,
    [PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.SendMessages],
  )) return;
  const target = await requireMentionedMember(message);
  if (!target || !await canManageMember(message, target)) return;
  if (!target.communicationDisabledUntilTimestamp) {
    return message.reply("ℹ️ Ce membre n'est pas en timeout.");
  }

  await target.timeout(null, `Timeout retiré par ${message.author.tag}`);
  return message.reply(`✅ Le timeout de **${target.user.tag}** a été retiré.`);
});
