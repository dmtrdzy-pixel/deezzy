import { PermissionFlagsBits } from "discord.js";
import { createPrefixCommand, requirePermissions } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("unban", async (message, args) => {
  if (!await requirePermissions(message, PermissionFlagsBits.BanMembers)) return;
  const userId = args[0];
  if (!/^\d{17,20}$/.test(userId ?? "")) {
    return message.reply("❌ Indiquez un ID utilisateur valide. Utilisation : +unban <ID>");
  }

  let ban;
  try {
    ban = await message.guild.bans.fetch(userId);
  } catch (error) {
    if (error.code === 10026) {
      return message.reply("❌ Aucun bannissement trouvé pour cet ID.");
    }
    throw error;
  }

  await message.guild.members.unban(userId);
  return message.reply(`✅ **${ban.user.tag}** peut de nouveau rejoindre le serveur.`);
});
