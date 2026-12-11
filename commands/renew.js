export default {
        name: "renew",

          async execute(message) {
              const requiredRoleId = "1580647289356025907";

                  // Vérification du rôle autorisé
                      if (!message.member?.roles.cache.has(requiredRoleId)) {
                            return;
                                }

                                    const oldChannel = message.channel;

                                        try {
                                              console.log(
                                                      `[RENEW] Début du renew de #${oldChannel.name} (${oldChannel.id})`,
                                                            );

                                                                  // Vérification des permissions du bot
                                                                        const botMember = oldChannel.guild.members.me;

                                                                              if (!botMember) {
                                                                                      console.error("[RENEW] Impossible de récupérer le membre du bot.");
                                                                                              return;
                                                                                                    }

                                                                                                          const permissions = oldChannel.permissionsFor(botMember);

                                                                                                                if (!permissions?.has("ManageChannels")) {
                                                                                                                        console.error(
                                                                                                                                  "[RENEW] Le bot n'a pas la permission Gérer les salons.",
                                                                                                                                          );

                                                                                                                                                  await message.reply(
                                                                                                                                                            "❌ Je n'ai pas la permission **Gérer les salons**.",
                                                                                                                                                                    ).catch(() => {});

                                                                                                                                                                            return;
                                                                                                                                                                                  }

                                                                                                                                                                                        // Création du nouveau salon avec les mêmes paramètres
                                                                                                                                                                                              console.log("[RENEW] Création du nouveau salon...");

                                                                                                                                                                                                    const newChannel = await oldChannel.clone({
                                                                                                                                                                                                            name: oldChannel.name,
                                                                                                                                                                                                                    reason: `Salon renew par ${message.author.tag}`,
                                                                                                                                                                                                                          });

                                                                                                                                                                                                                                console.log(
                                                                                                                                                                                                                                        `[RENEW] Nouveau salon créé : ${newChannel.id}`,
                                                                                                                                                                                                                                              );

                                                                                                                                                                                                                                                    // Remettre le nouveau salon à la même position
                                                                                                                                                                                                                                                          await newChannel.setPosition(oldChannel.position);

                                                                                                                                                                                                                                                                console.log("[RENEW] Position du salon restaurée.");

                                                                                                                                                                                                                                                                      // Supprimer l'ancien salon
                                                                                                                                                                                                                                                                            await oldChannel.delete(
                                                                                                                                                                                                                                                                                    `Salon renew par ${message.author.tag}`,
                                                                                                                                                                                                                                                                                          );

                                                                                                                                                                                                                                                                                                console.log("[RENEW] Ancien salon supprimé.");

                                                                                                                                                                                                                                                                                                      // Message de confirmation dans le nouveau salon
                                                                                                                                                                                                                                                                                                            await newChannel.send({
                                                                                                                                                                                                                                                                                                                    content: `<@${message.author.id}> salon recrée`,
                                                                                                                                                                                                                                                                                                                            allowedMentions: {
                                                                                                                                                                                                                                                                                                                                      users: [message.author.id],
                                                                                                                                                                                                                                                                                                                                              },
                                                                                                                                                                                                                                                                                                                                                    });

                                                                                                                                                                                                                                                                                                                                                          console.log("[RENEW] Renew terminé avec succès.");
                                                                                                                                                                                                                                                                                                                                                              } catch (error) {
                                                                                                                                                                                                                                                                                                                                                                    console.error("[RENEW] Erreur complète :", error);

                                                                                                                                                                                                                                                                                                                                                                          try {
                                                                                                                                                                                                                                                                                                                                                                                  await message.reply(
                                                                                                                                                                                                                                                                                                                                                                                            `❌ Le renew a échoué : \`${error.message}\``,
                                                                                                                                                                                                                                                                                                                                                                                                    );
                                                                                                                                                                                                                                                                                                                                                                                                          } catch {
                                                                                                                                                                                                                                                                                                                                                                                                                  console.error(
                                                                                                                                                                                                                                                                                                                                                                                                                            "[RENEW] Impossible d'envoyer le message d'erreur.",
                                                                                                                                                                                                                                                                                                                                                                                                                                    );
                                                                                                                                                                                                                                                                                                                                                                                                                                          }
                                                                                                                                                                                                                                                                                                                                                                                                                                              }
                                                                                                                                                                                                                                                                                                                                                                                                                                                },
                                                                                                                                                                                                                                                                                                                                                                                                                                                };