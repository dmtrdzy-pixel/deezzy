import { PermissionFlagsBits } from "discord.js";
import { createPrefixCommand, requirePermissions } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("rename", async (message, args) => {
  if (!await requirePermissions(message, PermissionFlagsBits.ManageGuild)) return;
  const name = args.join(" ").trim();
  if (!name || name.length > 100) {
    return message.reply("❌ Indiquez un nom de serveur de 1 à 100 caractères. Utilisation : +rename <nom>");
  }
  await message.guild.setName(name, `Renommé par ${message.author.tag}`);
  return message.reply(`✅ Serveur renommé en **${name}**.`);
});
