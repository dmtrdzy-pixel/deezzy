const AUTO_CHANNEL_ID = "1563585059842170940";

async function sendAutomaticMessage(client) {
  try {
      const channel = await client.channels.fetch(AUTO_CHANNEL_ID);

          if (!channel || !channel.isTextBased()) {
                console.error("[AUTO] Salon introuvable ou non textuel.");
                      return;
                          }

                              const message = await channel.send("@everyone");

                                  console.log("[AUTO] Message automatique envoyé.");

                                      // Suppression immédiate
                                          await message.delete().catch((error) => {
                                                console.error(
                                                        "[AUTO] Erreur lors de la suppression :",
                                                                error,
                                                                      );
                                                                          });

                                                                              console.log("[AUTO] Message automatique supprimé.");
                                                                                } catch (error) {
                                                                                    console.error("[AUTO] Erreur :", error);
                                                                                      }
                                                                                      }

                                                                                      function getMillisecondsUntil14h() {
                                                                                        const now = new Date();

                                                                                          const target = new Date(now);

                                                                                            target.setHours(14, 0, 0, 0);

                                                                                              // Si 14h est déjà passée aujourd'hui,
                                                                                                // programmer pour demain à 14h.
                                                                                                  if (target <= now) {
                                                                                                      target.setDate(target.getDate() + 1);
                                                                                                        }

                                                                                                          return target.getTime() - now.getTime();
                                                                                                          }

                                                                                                          export function startAutomaticMessage(client) {
                                                                                                            const delay = getMillisecondsUntil14h();

                                                                                                              console.log(
                                                                                                                  `[AUTO] Prochain message automatique à 14h00.`,
                                                                                                                    );

                                                                                                                      setTimeout(() => {
                                                                                                                          sendAutomaticMessage(client);

                                                                                                                              // Ensuite, tous les jours
                                                                                                                                  setInterval(() => {
                                                                                                                                        sendAutomaticMessage(client);
                                                                                                                                            }, 24 * 60 * 60 * 1000);
                                                                                                                                              }, delay);
                                                                                                                                              }