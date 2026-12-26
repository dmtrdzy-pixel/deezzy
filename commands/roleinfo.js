import { EmbedBuilder } from "discord.js";
import { createPrefixCommand, requireMentionedRole } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("roleinfo", async (message) => {
  if (!message.guild) {
    return message.reply("❌ Cette commande doit être utilisée dans un serveur.");
  }
  const role = await requireMentionedRole(message);
  if (!role) return;
  const embed = new EmbedBuilder()
    .setColor(role.color || "#3498DB")
    .setTitle(`Rôle ${role.name}`)
    .addFields(
      { name: "ID", value: role.id, inline: true },
      { name: "Membres", value: String(role.members.size), inline: true },
      { name: "Position", value: String(role.position), inline: true },
      { name: "Mentionnable", value: role.mentionable ? "Oui" : "Non", inline: true },
      { name: "Créé le", value: `<t:${Math.floor(role.createdTimestamp / 1000)}:F>`, inline: true },
    );
  return message.reply({ embeds: [embed] });
});
