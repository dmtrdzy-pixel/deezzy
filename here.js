const HERE_CHANNEL_ID = "1563585847624990861";

let lastHereMessage = null;

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;
    if (message.channel.id !== HERE_CHANNEL_ID) return;

      try {
          // Supprime l'ancien @here
              if (lastHereMessage) {
                    await lastHereMessage.delete().catch(() => {});
                        }

                            // Envoie le nouveau @here
                                lastHereMessage = await message.channel.send({
                                      content: "@here",
                                            allowedMentions: {
                                                    parse: ["everyone"],
                                                          },
                                                              });
                                                                } catch (error) {
                                                                    console.error("Erreur avec le système @here :", error);
                                                                      }
                                                                      });