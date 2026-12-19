export type ProhibitedGroup = { title: string; icon: string; items: string[] };

export const PROHIBITED: ProhibitedGroup[] = [
  {
    title: "Dilarang karantina Jepang",
    icon: "🥩",
    items: [
      "Daging & olahannya: abon, rendang, dendeng, sosis, bakso, nugget",
      "Bumbu/mi instan/kerupuk yang mengandung daging atau ekstrak daging",
      "Telur & produk telur mentah",
      "Buah & sayur segar, tanaman, biji/benih, tanah",
    ],
  },
  {
    title: "Berbahaya di bagasi pesawat",
    icon: "🔋",
    items: [
      "Power bank & baterai lithium cadangan (wajib di kabin, bukan bagasi)",
      "Korek api / korek gas, aerosol & semprotan mudah terbakar",
      "Bahan kimia, cat, cairan mudah terbakar, gas bertekanan",
      "Senjata, replika senjata, benda tajam berbahaya",
    ],
  },
  {
    title: "Melanggar hukum Jepang",
    icon: "⚖️",
    items: [
      "Narkotika & obat terlarang",
      "Obat mengandung pseudoefedrin, kodein, atau stimulan (sebagian obat flu/batuk)",
      "Barang palsu / KW dan pelanggaran merek",
      "Konten pornografi",
    ],
  },
  {
    title: "Dibatasi / perlu izin",
    icon: "⚠️",
    items: [
      "Rokok & alkohol (ada batas bebas bea)",
      "Obat-obatan dalam jumlah banyak",
      "Uang tunai di atas ¥1.000.000 (wajib deklarasi)",
    ],
  },
];

export const PROHIBITED_NOTE =
  "Jastiper berhak membuka dan memeriksa barang titipan, serta menolak barang yang dicurigai melanggar aturan di atas. Pengirim bertanggung jawab atas isi titipannya.";
