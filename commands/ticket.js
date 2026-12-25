import { PermissionFlagsBits } from "discord.js";
import { TICKET_PANEL_CHANNEL_ID } from "../config.js";
import { buildTicketPanelMessage } from "../lib/ticket-panel.js";

export default {
  name: "ticket",

  async execute(message) {
    if (!message.guild || !message.member) {
      await message.reply("Cette commande doit être utilisée dans un serveur.");
      return false;
    }

    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      await message.reply(
        "Vous devez être administrateur pour utiliser cette commande.",
      );
      return false;
    }

    try {
      const channel = await message.client.channels.fetch(
        TICKET_PANEL_CHANNEL_ID,
      );

      if (
        !channel?.isTextBased() ||
        typeof channel.send !== "function" ||
        channel.guildId !== message.guildId
      ) {
        throw new Error(
          `Le salon configuré (${TICKET_PANEL_CHANNEL_ID}) est introuvable ou inaccessible dans ce serveur.`,
        );
      }

      await channel.send(buildTicketPanelMessage());
      await message.reply("Le panneau de tickets a été publié.");
      return true;
    } catch (error) {
      console.error("Impossible de publier le panneau de tickets :", error);
      await message.reply(
        "Impossible de publier le panneau. Vérifie l’ID et les permissions du bot dans le salon configuré.",
      );
      return false;
    }
  },
};
