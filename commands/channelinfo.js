import { EmbedBuilder } from "discord.js";
import { createPrefixCommand } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("channelinfo", async (message) => {
  if (!message.guild) {
    return message.reply("❌ Cette commande doit être utilisée dans un serveur.");
  }
  const channel = message.channel;
  const embed = new EmbedBuilder()
    .setColor("#3498DB")
    .setTitle(`Salon ${channel.name}`)
    .addFields(
      { name: "ID", value: channel.id, inline: true },
      { name: "Type", value: String(channel.type), inline: true },
      { name: "Créé le", value: `<t:${Math.floor(channel.createdTimestamp / 1000)}:F>`, inline: true },
    );
  if ("topic" in channel && channel.topic) {
    embed.addFields({ name: "Sujet", value: channel.topic.slice(0, 1024) });
  }
  return message.reply({ embeds: [embed] });
});
