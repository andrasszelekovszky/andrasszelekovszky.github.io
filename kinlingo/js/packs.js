// Starter packs: real phrases for the situations people pick at setup.
// Each pack becomes one scenario. Meanings are in English for now.
// [front (target language), back (meaning), note]

export const CONTEXTS = [
  { id: 'couple', title: 'With my partner', emoji: '💬' },
  { id: 'daily', title: 'Daily life', emoji: '🚋' },
  { id: 'family', title: 'With family', emoji: '🏡' },
  { id: 'travel', title: 'Travelling', emoji: '🧳' },
  { id: 'cafe', title: 'At work: café', emoji: '☕' },
];

const P = {
  de: {
    cafe: [
      ['Guten Morgen! Was darf es sein?', 'Good morning! What can I get you?', 'Use Sie with customers.'],
      ['Möchten Sie das hier trinken oder mitnehmen?', 'For here or to take away?', ''],
      ['Mit Hafermilch oder normaler Milch?', 'With oat milk or regular milk?', ''],
      ['Einen Moment, bitte.', 'One moment, please.', ''],
      ['Haben Sie Allergien?', 'Do you have any allergies?', ''],
      ['Das ist leider aus.', "Sorry, we're out of that.", ''],
      ['Das macht sechs Franken fünfzig.', "That's 6.50 francs.", ''],
      ['Zahlen Sie mit Karte oder bar?', 'Card or cash?', ''],
      ['Möchten Sie eine Quittung?', 'Would you like a receipt?', ''],
      ['Könnten Sie das bitte wiederholen?', 'Could you repeat that, please?', ''],
      ['Können Sie bitte Hochdeutsch sprechen?', 'Could you speak standard German, please?', 'Your rescue phrase when the dialect is too fast.'],
      ['Schönen Tag noch!', 'Have a nice day!', ''],
    ],
    couple: [
      ['Ich hab dich lieb.', 'I love you (warm, everyday).', '"Ich liebe dich" is stronger.'],
      ['Wie war dein Tag?', 'How was your day?', ''],
      ['Was wollen wir heute Abend essen?', 'What shall we eat tonight?', ''],
      ['Ich vermisse dich.', 'I miss you.', ''],
      ['Kannst du mir helfen?', 'Can you help me?', ''],
      ['Ich bin stolz auf dich.', "I'm proud of you.", ''],
      ['Gehen wir am Wochenende spazieren?', 'Shall we go for a walk at the weekend?', ''],
      ['Schlaf gut!', 'Sleep well!', ''],
    ],
    daily: [
      ['Entschuldigung, wo ist der Bahnhof?', 'Excuse me, where is the station?', ''],
      ['Ich verstehe nicht.', "I don't understand.", ''],
      ['Wie viel kostet das?', 'How much is this?', ''],
      ['Ich hätte gern ein Brot.', "I'd like a loaf of bread.", ''],
      ['Sprechen Sie Englisch?', 'Do you speak English?', ''],
      ['Danke, gleichfalls!', 'Thanks, you too!', ''],
      ['Bis später!', 'See you later!', ''],
      ['Das passt mir gut.', 'That works for me.', ''],
    ],
    family: [
      ['Wie geht es euch?', 'How are you all?', 'euch = you, plural'],
      ['Schön, euch zu sehen!', 'Lovely to see you!', ''],
      ['Das Essen ist sehr lecker.', 'The food is delicious.', ''],
      ['Erzähl mal!', 'Tell me about it!', ''],
    ],
    travel: [
      ['Ein Ticket nach Bern, bitte.', 'A ticket to Bern, please.', ''],
      ['Wann fährt der nächste Zug?', 'When does the next train leave?', ''],
      ['Ist dieser Platz frei?', 'Is this seat free?', ''],
      ['Ich habe ein Zimmer reserviert.', 'I have a room booked.', ''],
    ],
  },
  gsw: {
    cafe: [
      ['Grüezi mitenand!', 'Hello, everyone! (formal)', ''],
      ['Was hetted Sie gern?', 'What would you like?', ''],
      ['En Kafi Crème, bitte.', 'A coffee with cream, please.', 'The default Swiss coffee order.'],
      ['E Schale, bitte.', 'A milky coffee, please.', 'Like a café au lait.'],
      ['Es Gipfeli, bitte.', 'A croissant, please.', ''],
      ['Zum Mitnää?', 'To take away?', ''],
      ['Stimmt so.', 'Keep the change.', 'What customers say when tipping.'],
      ['Merci vilmal!', 'Thanks a lot!', 'In Bern: Merci viumau.'],
      ['Chönd Sie das nomal säge?', 'Could you say that again?', ''],
      ['En Guete!', 'Enjoy your meal!', ''],
      ['Uf Widerluege!', 'Goodbye! (formal)', ''],
      ['Ade!', 'Bye!', ''],
    ],
    daily: [
      ['Grüezi!', 'Hello! (to one person, formal)', ''],
      ['Hoi!', 'Hi! (informal)', ''],
      ['Wie gahts?', "How's it going?", ''],
      ['Mir gahts guet, merci.', "I'm doing well, thanks.", ''],
      ['Ich verstah nöd.', "I don't understand.", ''],
      ['Was choschtet das?', 'How much is this?', ''],
      ['Tschüss!', 'Bye!', ''],
      ['Bis spöter!', 'See you later!', ''],
    ],
  },
  hu: {
    couple: [
      ['Szeretlek.', 'I love you.', ''],
      ['Hogy telt a napod?', 'How was your day?', ''],
      ['Mit együnk ma este?', 'What shall we eat tonight?', ''],
      ['Hiányzol.', 'I miss you.', 'Literally: you are missing.'],
      ['Segítesz?', 'Will you help me?', ''],
      ['Büszke vagyok rád.', "I'm proud of you.", ''],
      ['Menjünk sétálni hétvégén?', 'Shall we go for a walk at the weekend?', ''],
      ['Jó éjszakát!', 'Good night!', ''],
    ],
    daily: [
      ['Jó napot kívánok!', 'Good day! (formal)', ''],
      ['Szia!', 'Hi! / Bye! (informal)', ''],
      ['Köszönöm szépen.', 'Thank you very much.', ''],
      ['Nem értem.', "I don't understand.", ''],
      ['Mennyibe kerül?', 'How much is it?', ''],
      ['Egy kávét kérek.', "I'd like a coffee, please.", ''],
      ['Elnézést!', 'Excuse me!', ''],
      ['Viszontlátásra!', 'Goodbye! (formal)', ''],
    ],
    family: [
      ['Hogy vagytok?', 'How are you all?', ''],
      ['Nagyon finom!', "It's delicious!", ''],
      ['Egészségedre!', 'Cheers! / Bless you!', ''],
      ['Örülök, hogy látlak!', "I'm glad to see you!", ''],
    ],
  },
  fr: {
    daily: [
      ["Bonjour, je voudrais un café, s'il vous plaît.", "Hello, I'd like a coffee, please.", ''],
      ['Excusez-moi, où est la gare ?', 'Excuse me, where is the station?', ''],
      ['Je ne comprends pas.', "I don't understand.", ''],
      ['Combien ça coûte ?', 'How much does it cost?', ''],
      ["Vous pouvez répéter, s'il vous plaît ?", 'Could you repeat that, please?', ''],
      ['Bonne journée !', 'Have a nice day!', ''],
      ['À tout à l’heure !', 'See you later (today)!', ''],
      ['Merci beaucoup !', 'Thank you very much!', ''],
    ],
    couple: [
      ["Je t'aime.", 'I love you.', ''],
      ["Comment s'est passée ta journée ?", 'How was your day?', ''],
      ['On mange quoi ce soir ?', "What are we eating tonight?", ''],
      ["Tu m'as manqué.", 'I missed you.', ''],
      ['Dors bien.', 'Sleep well.', ''],
      ['Je suis fier de toi.', "I'm proud of you.", 'fière if you are a woman.'],
    ],
  },
  es: {
    daily: [
      ['Buenos días, un café con leche, por favor.', 'Good morning, a coffee with milk, please.', ''],
      ['Perdone, ¿dónde está la estación?', 'Excuse me, where is the station?', ''],
      ['No entiendo.', "I don't understand.", ''],
      ['¿Cuánto cuesta?', 'How much is it?', ''],
      ['¿Puede repetir, por favor?', 'Could you repeat that, please?', ''],
      ['¡Que tenga un buen día!', 'Have a nice day!', ''],
      ['¡Hasta luego!', 'See you later!', ''],
      ['Muchas gracias.', 'Thank you very much.', ''],
    ],
  },
  it: {
    daily: [
      ['Buongiorno, un cappuccino, per favore.', 'Good morning, a cappuccino, please.', ''],
      ["Scusi, dov'è la stazione?", 'Excuse me, where is the station?', ''],
      ['Non capisco.', "I don't understand.", ''],
      ['Quanto costa?', 'How much is it?', ''],
      ['Può ripetere, per favore?', 'Could you repeat that, please?', ''],
      ['Buona giornata!', 'Have a nice day!', ''],
      ['A dopo!', 'See you later!', ''],
      ['Grazie mille.', 'Thanks a lot.', ''],
    ],
  },
};

export const packFor = (lang, context) => (P[lang] && P[lang][context]) || [];
export const hasPacks = lang => !!P[lang];
