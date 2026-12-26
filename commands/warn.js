import { PermissionFlagsBits } from "discord.js";
import {
  createPrefixCommand,
  requirePermissions,
} from "../lib/prefix-command-utils.js";
import { WARN_STORAGE_ADAPTER } from "../lib/warn-system.js";

export default createPrefixCommand("warn", async (message) => {
  if (!await requirePermissions(message, PermissionFlagsBits.ModerateMembers)) return;
  const member = message.mentions.members.first();
  if (!member) {
    return message.reply("❌ Utilisation : +warn @membre [raison]");
  }

  if (!WARN_STORAGE_ADAPTER) {
    return message.reply("ℹ️ Le système Warn est en préparation et n'est pas encore activé.");
  }
});
