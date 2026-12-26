import { EmbedBuilder } from "discord.js";
import { createPrefixCommand } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("serverinfo", async (message) => {
  const guild = message.guild;
  if (!guild) return message.reply("❌ Cette commande doit être utilisée dans un serveur.");
  const owner = await guild.fetchOwner();
  const embed = new EmbedBuilder()
    .setColor("#3498DB")
    .setTitle(guild.name)
    .addFields(
      { name: "ID", value: guild.id, inline: true },
      { name: "Propriétaire", value: owner.user.tag, inline: true },
      { name: "Membres", value: String(guild.memberCount), inline: true },
      { name: "Salons", value: String(guild.channels.cache.size), inline: true },
      { name: "Rôles", value: String(guild.roles.cache.size), inline: true },
      { name: "Créé le", value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`, inline: true },
    );
  const icon = guild.iconURL({ size: 256 });
  if (icon) embed.setThumbnail(icon);
  return message.reply({ embeds: [embed] });
});
