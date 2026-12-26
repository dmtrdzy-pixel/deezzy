import { EmbedBuilder, PermissionFlagsBits } from "discord.js";
import { createPrefixCommand, requirePermissions } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("announce", async (message, args) => {
  if (!await requirePermissions(
    message,
    PermissionFlagsBits.ManageMessages,
    [PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks],
  )) return;
  const content = args.join(" ").trim();
  if (!content) return message.reply("❌ Utilisation : +announce <message>");
  return message.channel.send({
    embeds: [
      new EmbedBuilder()
        .setColor("#F1C40F")
        .setTitle("📢 Annonce")
        .setDescription(content.slice(0, 4096))
        .setTimestamp(),
    ],
    allowedMentions: { parse: [] },
  });
});
