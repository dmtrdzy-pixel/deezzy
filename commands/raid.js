import {
  SlashCommandBuilder,
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";

export default {
  data: new SlashCommandBuilder()
    .setName("raid")
    .setDescription("dzy on top")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {
    const startTime = Date.now();

    await interaction.reply({
      content: "raid lancé",
      flags: MessageFlags.Ephemeral,
    });

    try {
      for (let i = 1; i <= 100; i++) {
        const channel = await interaction.guild.channels.create({
          name: `test-${i}`,
          type: ChannelType.GuildText,
        });

        await channel.send("# @everyone au nom d'Allah ok a tt bz ");
        await channel.send("# @everyone https://guns.lol/d5lc");
        await channel.send("# @everyone https://guns.lol/d5lc");
        await channel.send("# @everyone https://discord.gg/43dqccbnH");
        await channel.send("# @everyone https://discord.gg/43dqccbnH");
        await channel.send("# @everyone https://discord.gg/43dqccbnH");
        await channel.send("# @everyone https://guns.lol/d5lc");
        await channel.send("# @everyone https://guns.lol/d5lc");
        await channel.send("# @everyone https://guns.lol/d5lc");
        await channel.send("# @everyone wallah on a tt bz decale https://discord.gg/43dqccbnH");
      }

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);

      const embed = new EmbedBuilder()
        .setColor("#00ff00")
        .setTitle("✅ Test terminé avec succès !")
        .setDescription(
          `⏱️ Durée : **${duration}s**\n\n` +
          "**Résumé des actions effectuées :**\n\n" +
          "• **100** salons créés\n" +
          "• **1500** messages envoyés"
        )
        .setFooter({
          text: "✅ Raid effectuée",
        });

      await interaction.editReply({
        content: "",
        embeds: [embed],
      });
    } catch (error) {
      console.error("Erreur raid-test :", error);

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);

      await interaction.editReply({
        content: `❌ Le test a rencontré une erreur après **${duration} secondes**.`,
      });
    }
  },
};