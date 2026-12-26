import { PermissionFlagsBits } from "discord.js";
import { createPrefixCommand, requirePermissions } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("createrole", async (message, args) => {
  if (!await requirePermissions(message, PermissionFlagsBits.ManageRoles)) return;
  const name = args.join(" ").trim();
  if (!name || name.length > 100) {
    return message.reply("❌ Indiquez un nom de rôle de 1 à 100 caractères. Utilisation : +createrole <nom>");
  }
  const role = await message.guild.roles.create({ name });
  return message.reply(`✅ Rôle ${role} créé.`);
});
