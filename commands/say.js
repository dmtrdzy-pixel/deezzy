import { PermissionFlagsBits } from "discord.js";
import { createPrefixCommand, requirePermissions } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("say", async (message, args) => {
  if (!await requirePermissions(
    message,
    PermissionFlagsBits.ManageMessages,
    [PermissionFlagsBits.ManageMessages, PermissionFlagsBits.SendMessages],
  )) return;
  const content = args.join(" ").trim();
  if (!content) return message.reply("❌ Utilisation : +say <message>");
  await message.delete();
  return message.channel.send({ content, allowedMentions: { parse: [] } });
});
