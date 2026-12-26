import { EmbedBuilder } from "discord.js";
import { createPrefixCommand } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("userinfo", async (message) => {
  if (!message.guild || !message.member) {
    return message.reply("❌ Cette commande doit être utilisée dans un serveur.");
  }
  const member = message.mentions.members.first() ?? message.member;
  const embed = new EmbedBuilder()
    .setColor("#3498DB")
    .setTitle(`Informations de ${member.user.tag}`)
    .setThumbnail(member.displayAvatarURL())
    .addFields(
      { name: "ID", value: member.id, inline: true },
      { name: "Compte créé", value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:F>`, inline: true },
      { name: "A rejoint", value: member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>` : "Inconnu", inline: true },
      { name: "Rôles", value: member.roles.cache.filter((role) => role.id !== message.guild.id).map((role) => role.toString()).join(", ").slice(0, 1024) || "Aucun" },
    );
  return message.reply({ embeds: [embed] });
});
