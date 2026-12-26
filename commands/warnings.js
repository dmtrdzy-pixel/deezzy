import { PermissionFlagsBits } from "discord.js";
import {
  createPrefixCommand,
  requirePermissions,
} from "../lib/prefix-command-utils.js";
import { WARN_STORAGE_ADAPTER } from "../lib/warn-system.js";

export default createPrefixCommand("warnings", async (message) => {
  if (!await requirePermissions(message, PermissionFlagsBits.ModerateMembers)) return;
  if (!message.mentions.members.first()) {
    return message.reply("❌ Utilisation : +warnings @membre");
  }

  if (!WARN_STORAGE_ADAPTER) {
    return message.reply("ℹ️ Le système Warn est en préparation et n'est pas encore activé.");
  }
});
