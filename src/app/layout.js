import './globals.css';
import MLProvider from '@/components/MLProvider';

export const metadata = {
  title: 'SIGAP Sekolah — Sistem Identifikasi Gejala Anak berisiko Putus Sekolah',
  description: 'Platform AI prediksi risiko putus sekolah dengan Random Forest. Membantu Guru BK mengidentifikasi siswa berisiko dan memberikan intervensi tepat waktu.',
  keywords: 'SIGAP, putus sekolah, AI, prediksi, guru BK, pendidikan Indonesia',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <MLProvider>{children}</MLProvider>
      </body>
    </html>
  );
}
