import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from "discord.js";

export function buildTicketPanelMessage() {
  return {
    embeds: [
      new EmbedBuilder()
        .setTitle("Tickets")
        .setDescription(
          "Utiliser ce menu pour créer un ticket & contacter le personnel",
        )
        .setColor("#2C6BDC"),
    ],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("ticket_open")
          .setLabel("Ouvrir un ticket")
          .setStyle(ButtonStyle.Secondary),
      ),
    ],
  };
}
