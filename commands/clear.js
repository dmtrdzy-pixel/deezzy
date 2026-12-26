import { PermissionFlagsBits } from "discord.js";
import { createPrefixCommand, requirePermissions } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("clear", async (message, args) => {
  if (!await requirePermissions(
    message,
    PermissionFlagsBits.ManageMessages,
    [PermissionFlagsBits.ManageMessages, PermissionFlagsBits.SendMessages],
  )) return;

  const count = Number(args[0]);
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    return message.reply("❌ Indiquez un nombre entier entre 1 et 100. Utilisation : +clear <nombre>");
  }

  const deleted = await message.channel.bulkDelete(count, true);
  return message.channel.send(`✅ ${deleted.size} message(s) supprimé(s).`);
});
