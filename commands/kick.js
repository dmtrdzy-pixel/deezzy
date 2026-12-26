import { PermissionFlagsBits } from "discord.js";
import {
  canManageMember,
  createPrefixCommand,
  requireMentionedMember,
  requirePermissions,
} from "../lib/prefix-command-utils.js";

export default createPrefixCommand("kick", async (message, args) => {
  if (!await requirePermissions(
    message,
    PermissionFlagsBits.KickMembers,
    [PermissionFlagsBits.KickMembers, PermissionFlagsBits.SendMessages],
  )) return;
  const target = await requireMentionedMember(message);
  if (!target || !await canManageMember(message, target)) return;

  const reason = args.slice(1).join(" ").trim() || "Aucune raison fournie";
  await target.kick(reason);
  return message.reply(`✅ **${target.user.tag}** a été expulsé. Raison : ${reason}`);
});
