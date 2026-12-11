import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { TICKET_PANEL_CHANNEL_ID } from "../config.js";
import { buildTicketPanelMessage } from "../lib/ticket-panel.js";

export default {
  data: new SlashCommandBuilder()
    .setName("ticket-panel")
    .setDescription("Publie le panneau de tickets."),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      await interaction.reply({
        content: "Cette commande doit être utilisée dans le serveur.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const channel = await interaction.client.channels.fetch(
        TICKET_PANEL_CHANNEL_ID,
      );

      if (
        !channel?.isTextBased() ||
        typeof channel.send !== "function" ||
        channel.guildId !== interaction.guildId
      ) {
        throw new Error(
          `Le salon configuré (${TICKET_PANEL_CHANNEL_ID}) est introuvable ou inaccessible dans ce serveur.`,
        );
      }

      await channel.send(buildTicketPanelMessage());
      await interaction.editReply("Le panneau de tickets a été publié.");
    } catch (error) {
      console.error("Impossible de publier le panneau de tickets :", error);
      await interaction.editReply(
        "Impossible de publier le panneau. Vérifie l’ID et les permissions du bot dans le salon configuré.",
      );
    }
  },
};
