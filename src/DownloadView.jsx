import React from 'react'
import { Download } from 'lucide-react'
import { PageHead } from './UI.jsx'

const release = 'https://github.com/florianmatthiashasan/privat-algoritma/releases/latest/download'
const platforms = [
  { id: 'windows', name: 'Windows', file: 'Parti-Buyuklugu-Windows.exe', needs: 'Windows 10 veya 11 · 64 bit', steps: [
    <>İndirilen <b>.exe</b> dosyası açılır.</>,
    <>“Windows bilgisayarınızı korudu” uyarısı çıkarsa <b>Ek bilgi</b> → <b>Yine de çalıştır</b> seçilir.</>,
    <>Kurulum yönetici hakkı istemeden tamamlanır; uygulama kendiliğinden açılır ve masaüstüne kısayol eklenir.</>,
  ] },
  { id: 'mac', name: 'Mac', file: 'Parti-Buyuklugu-macOS.dmg', needs: 'macOS 13 veya üzeri · Apple Silicon ve Intel', steps: [
    <>İndirilen <b>.dmg</b> dosyası açılır ve uygulama <b>Applications</b> klasörüne sürüklenir.</>,
    <>Uygulama bir kez açılır; macOS doğrulama uyarısı gösterirse pencere kapatılır.</>,
    <><b>Sistem Ayarları → Gizlilik ve Güvenlik</b> bölümünde <b>Yine de Aç</b> seçilir. Bu adım yalnız ilk açılışta gerekir.</>,
  ] },
]
const agent = navigator.userAgent
const current = /Windows/.test(agent) ? 'windows' : /Macintosh/.test(agent) && navigator.maxTouchPoints < 2 ? 'mac' : null

export default function DownloadView() {
  const sorted = [...platforms].sort((a, b) => (b.id === current) - (a.id === current))
  return <>
    <PageHead title="Masaüstü uygulamasını indir">Bütün çalışma alanı bilgisayara kurulan bir uygulama olarak kullanılabilir: problem çözümü, 300 problemlik deney, grafikler ve rapor. İnternet bağlantısı yalnız indirme için gerekir.</PageHead>
    <section className="two-col">{sorted.map(p => <div className="card" key={p.id}>
      <div className="card-head"><div><h2>{p.name}</h2><p>{p.needs}</p></div>{p.id === current && <span className="badge badge-exact nowrap">Bu bilgisayar</span>}</div>
      <div className="card-body"><a className={`${p.id === current || !current ? 'run-button' : 'secondary-button'} platform-download`} href={`${release}/${p.file}`}><Download size={17}/>{p.name} için indir</a><h3 className="section-title">Kurulum</h3><ol className="help-steps">{p.steps.map((step, i) => <li key={i}>{step}</li>)}</ol></div>
    </div>)}</section>
    <section className="card"><div className="card-body download-notes">
      <p><b>Güvenlik uyarısı neden çıkar?</b> Uygulama ücretli bir geliştirici sertifikasıyla imzalanmadığı için Windows ve macOS ilk açılışta onay ister.</p>
      <p><b>Kayıtlar:</b> Tarayıcıdaki veriler uygulamaya kendiliğinden geçmez. Problemler <a href="#data">Veri ve kayıtlar</a>, deneyler <a href="#reports">Rapor</a> sayfasından JSON olarak indirilip uygulamada yeniden açılabilir.</p>
    </div></section>
  </>
}
