import { PermissionFlagsBits } from "discord.js";
import {
  canManageMember,
  createPrefixCommand,
  parseDuration,
  requireMentionedMember,
  requirePermissions,
} from "../lib/prefix-command-utils.js";

export default createPrefixCommand("timeout", async (message, args) => {
  if (!await requirePermissions(
    message,
    PermissionFlagsBits.ModerateMembers,
    [PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.SendMessages],
  )) return;
  const target = await requireMentionedMember(message);
  if (!target || !await canManageMember(message, target)) return;

  const seconds = parseDuration(args[1] ?? "");
  if (!seconds) {
    return message.reply("❌ Durée invalide. Exemples : 30s, 10m, 2h, 1d (maximum 28 jours).");
  }

  await target.timeout(seconds * 1000, `Timeout demandé par ${message.author.tag}`);
  return message.reply(`✅ **${target.user.tag}** a été mis en timeout pour ${args[1]}.`);
});
