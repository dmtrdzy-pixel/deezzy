import { EmbedBuilder } from "discord.js";
import { createPrefixCommand } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("botinfo", async (message) => {
  const user = message.client.user;
  const embed = new EmbedBuilder()
    .setColor("#3498DB")
    .setTitle(`À propos de ${user.username}`)
    .setThumbnail(user.displayAvatarURL({ size: 256 }))
    .addFields(
      { name: "ID", value: user.id, inline: true },
      { name: "Serveurs", value: String(message.client.guilds.cache.size), inline: true },
      { name: "Commandes préfixées", value: String(message.client.prefixCommands.size), inline: true },
      { name: "Créé le", value: `<t:${Math.floor(user.createdTimestamp / 1000)}:F>`, inline: true },
    );
  return message.reply({ embeds: [embed] });
});
