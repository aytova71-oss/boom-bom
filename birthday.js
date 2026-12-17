const { onSchedule } = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
if (!admin.apps.length) admin.initializeApp();

exports.birthdayGift = onSchedule(
  { schedule: "5 * * * *", timeZone: "Asia/Baku" },
  async () => {
    const db = admin.firestore();
    const now = new Date(Date.now() + 4 * 3600000);
    const d = now.getUTCDate(), m = now.getUTCMonth() + 1, y = now.getUTCFullYear();
    const leap = new Date(Date.UTC(y, 1, 29)).getUTCMonth() === 1;
    const days = (!leap && m === 2 && d === 28) ? [28, 29] : [d];

    const snap = await db.collection("birthdays").where("m", "==", m).get();

    for (const b of snap.docs.filter((x) => days.includes(x.data().d))) {
      const id = b.id;
      const log = db.doc(`birthdayLog/${id}_${y}`);
      const wallet = db.doc(`wallets/${id}`);
      await db.runTransaction(async (tx) => {
        const [done, w] = await Promise.all([tx.get(log), tx.get(wallet)]);
        if (done.exists || !w.exists) return;
        const name = b.data().name || "Oyunçu";
        const ts = admin.firestore.FieldValue.serverTimestamp();
        tx.update(wallet, { balance: admin.firestore.FieldValue.increment(5000) });
        tx.set(log, { id, name, year: y, gift: 5000, ts });
        tx.set(db.doc(`inbox/${id}/items/bd_${y}`), {
          kind: "dm",
          title: "🎂 Ad gününüz mübarək!",
          body: `Hörmətli ${name}! Qadient ailəsi sizi təbrik edir. 🎁 +5000 jeton`,
          by: "Qadient", read: false, ts,
        });
      }).catch((e) => console.error(id, e));
    }
  }
);
