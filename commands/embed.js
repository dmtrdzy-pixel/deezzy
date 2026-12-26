import { EmbedBuilder, PermissionFlagsBits } from "discord.js";
import { createPrefixCommand, requirePermissions } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("embed", async (message, args) => {
  if (!await requirePermissions(
    message,
    PermissionFlagsBits.ManageMessages,
    [PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks],
  )) return;
  const content = args.join(" ").trim();
  if (!content) return message.reply("❌ Utilisation : +embed <message>");
  return message.channel.send({
    embeds: [new EmbedBuilder().setColor("#3498DB").setDescription(content.slice(0, 4096))],
    allowedMentions: { parse: [] },
  });
});
