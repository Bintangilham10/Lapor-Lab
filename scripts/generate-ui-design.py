"""Generate editable SVG design boards; no application or real report data."""
from pathlib import Path
from html import escape
import json
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs' / 'design'
OUT.mkdir(parents=True, exist_ok=True)
PINE = '#173C35'
GREEN = '#17624F'
INK = '#182E28'
MUTED = '#53675F'
LINE = '#DBE5DF'
CONTROL = '#71847B'
BG = '#F3F6F3'
LIME = '#D8F491'
BOARDS = []

class Board:
    def __init__(self, name, title, w=1440, h=1040):
        self.name, self.title, self.w, self.h = name, title, w, h
        self.parts = []
        self.rect(0, 0, w, h, BG, r=0)
    def rect(self, x, y, w, h, fill='white', stroke=None, r=12):
        self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"'+(f' stroke="{stroke}"' if stroke else '')+'/>')
    def text(self, x, y, text, size=16, color=INK, weight=400):
        self.parts.append(f'<text x="{x}" y="{y}" font-family="Arial, sans-serif" font-size="{size}" font-weight="{weight}" fill="{color}">{escape(str(text))}</text>')
    def lines(self, x, y, lines, size=16, color=MUTED, gap=25, weight=400):
        for i, line in enumerate(lines): self.text(x, y+i*gap, line, size, color, weight)
    def line(self, x, y, x2, y2, color=LINE):
        self.parts.append(f'<path d="M{x} {y} L{x2} {y2}" fill="none" stroke="{color}"/>')
    def circle(self, x, y, r, fill):
        self.parts.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"/>')
    def button(self, x, y, label, w=180, kind='primary'):
        fill, text = (GREEN, 'white') if kind=='primary' else ('white', PINE)
        self.rect(x,y,w,48,fill,CONTROL if kind!='primary' else None,8)
        self.text(x+18,y+30,label,15,text,700)
    def pill(self,x,y,label,tone='green',w=136):
        colors={'green':('#E3F0E8',GREEN),'amber':('#FFF0D5','#84530C'),'gray':('#EEF1EF',MUTED),'blue':('#E7EEF9','#315887'),'red':('#FCE9E7','#A53730')}
        fill, ink = colors[tone]
        self.rect(x,y,w,30,fill,r=6); self.text(x+12,y+20,label,13,ink,700)
    def field(self,x,y,label,value='',w=550,h=48):
        self.text(x,y,label,14,INK,700)
        self.rect(x,y+14,w,h,'white',CONTROL,8)
        if value: self.text(x+16,y+43,value,15,MUTED)
    def header(self,active='Beranda'):
        self.rect(0,0,self.w,84,'white',r=0)
        self.text(54,49,'LaporLab',27,PINE,700)
        self.text(214,49,'Pelaporan integritas praktikum',14,MUTED)
        for x,label in [(780,'Beranda'),(894,'Panduan')]:
            self.text(x,49,label,15,GREEN if label==active else MUTED,700 if label==active else 400)
        self.button(1094,18,'Lacak Laporan',151,'secondary')
        self.text(1270,49,'Portal Petugas',14,MUTED)
        self.line(0,84,self.w,84)
    def footer(self,y=1008):
        self.text(56,y,'LaporLab · Kelompok 5 · Pendidikan Kewarganegaraan',13,MUTED)
        self.text(1105,y,'PROTOTIPE / DATA SIMULASI',12,MUTED,700)
    def steps(self,current):
        labels=['Pelapor','Kejadian','Bukti','Tinjau']
        for i,label in enumerate(labels):
            x=130+i*294
            if i<3: self.line(x+40,218,x+278,218)
            self.circle(x,218,17,GREEN if i<=current else '#E2E9E4')
            self.text(x-4,224,str(i+1),14,'white' if i<=current else MUTED,700)
            self.text(x+29,224,label,16,GREEN if i==current else MUTED,700 if i==current else 400)
    def form(self,title,subtitle,current):
        self.header(); self.text(110,140,title,30,PINE,700); self.text(110,175,subtitle,16,MUTED)
        self.steps(current)
        self.rect(110,264,812,672,'white',LINE)
        self.rect(950,264,380,268,PINE)
        self.text(978,308,'Sebelum melanjutkan',21,'white',700)
        self.lines(978,350,['Ceritakan yang Anda ketahui.','Pisahkan pengalaman langsung','dari informasi orang lain.','','Laporan akan diperiksa sebelum','ditindaklanjuti oleh petugas.'],16,'#DFEBE3')
        self.pill(950,558,'Mode demonstrasi','amber',166)
        self.lines(950,616,['Gunakan data contoh.','Jangan masukkan identitas atau','bukti kejadian sungguhan.'],15)
        self.footer()
    def sidebar(self,role,active='Ringkasan'):
        self.rect(0,0,254,self.h,PINE,r=0)
        self.text(30,57,'LaporLab',27,'white',700)
        self.text(30,116,'PORTAL PETUGAS',12,'#B3CABD',700)
        self.rect(20,140,214,76,'#244A40',r=9)
        self.text(34,169,'Laboratorium Demo',16,'white',700)
        self.text(34,194,role,14,'#D4E4D9')
        menu=['Ringkasan','Laporan']
        if role=='Administrator': menu+=['Anggota & akun']
        for i,label in enumerate(menu):
            y=260+58*i
            if label==active: self.rect(20,y-30,214,46,LIME,r=8)
            self.text(42,y,label,16,PINE if label==active else '#DFEAE3',700 if label==active else 400)
        self.text(30,self.h-105,'AKUN SIMULASI',12,'#B3CABD',700)
        self.text(30,self.h-76,role,16,'white',700)
        self.text(30,self.h-40,'Keluar',14,'#D4E4D9')
        self.rect(254,0,self.w-254,84,'white',r=0)
        self.text(290,49,'Laboratorium Demo / '+active,15,MUTED)
        self.pill(1214,25,'SIMULASI','amber',116)
    def save(self):
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}" role="img" aria-label="{escape(self.title)}">'+''.join(self.parts)+'</svg>'
        (OUT/(self.name+'.svg')).write_text(svg,encoding='utf-8')
        BOARDS.append({'file':self.name+'.svg','title':self.title,'width':self.w,'height':self.h})

# Public entry prioritizes the two tasks: report and track.
b=Board('01-beranda-desktop','Beranda · desktop',h=1120); b.header()
b.text(56,140,'Demonstrasi untuk laboratorium · Gunakan data contoh',15,MUTED)
b.lines(56,226,['Laporkan dugaan pelanggaran','integritas praktikum.'],43,PINE,55,700)
b.lines(56,333,['Untuk praktikan dan asisten laboratorium. Ceritakan kejadian','yang Anda ketahui; nama dan identitas pelapor tidak wajib diisi.'],18,MUTED,29)
b.button(56,410,'Buat laporan',205); b.button(280,410,'Baca panduan',193,'secondary')
b.rect(964,182,420,326,'white',LINE,12); b.text(990,228,'Sudah mengirim laporan?',24,PINE,700)
b.lines(990,271,['Gunakan kode rahasia yang disimpan','untuk melihat status atau menjawab','permintaan informasi dari petugas.'],16,MUTED,27)
b.button(990,389,'Lacak laporan',368); b.text(990,478,'Tidak perlu membuat akun pelapor.',14,MUTED)
b.line(56,550,1384,550)
b.text(56,608,'Siapkan informasi kejadian',27,PINE,700)
b.lines(56,653,['Lab, waktu dan konteks praktikum.','Pihak yang diduga terlibat, jika diketahui.','Kronologi dan informasi pendukung yang dapat diperiksa.'],17,MUTED,34)
b.text(56,793,'Gambar bukti opsional.',17,INK,700); b.text(56,825,'Jelaskan kaitan bukti dengan kejadian, bukan hanya mengunggah gambar.',16,MUTED)
b.text(964,608,'Setelah laporan dikirim',24,PINE,700)
b.lines(964,653,['Simpan kode rahasia laporan.','Admin memeriksa kelengkapan.','Petugas dapat meminta klarifikasi.','Pantau status hingga hasil penanganan.'],16,MUTED,34)
b.rect(56,912,1328,112,'#E5EDE6',r=10); b.text(82,953,'Bagian dari usulan Program SAKSI',23,PINE,700)
b.text(82,990,'Proyek Kelompok 5. Belum menjadi kanal resmi kampus dan belum menerima laporan sungguhan.',16,MUTED)
b.footer(1082); b.save()

b=Board('02-form-pelapor-desktop','Formulir · jenis pelapor'); b.form('Buat laporan','Mulai dengan memilih laboratorium dan jenis pelapor.',0)
b.text(142,310,'Tentang pelapor',24,PINE,700); b.field(142,351,'Laboratorium *','Laboratorium Demo',748)
b.text(142,450,'Anda melapor sebagai *',14,INK,700)
for x,title,sub,selected in [(142,'Praktikan','Peserta kegiatan praktikum',True),(524,'Asisten Laboratorium','Asisten yang bertugas',False)]:
    b.rect(x,468,366,94,'#EDF6EC' if selected else 'white',GREEN if selected else LINE,9)
    b.circle(x+24,496,8,GREEN if selected else CONTROL); b.text(x+44,502,title,18,PINE,700); b.text(x+20,536,sub,14,MUTED)
b.rect(142,585,748,66,'#F0F5EF',r=8); b.lines(158,612,['Identitas tidak wajib diisi.','Kosongkan jika ingin melapor secara anonim.'],15,MUTED,22)
b.field(142,686,'Nama pelapor · opsional','Nama Anda',360); b.field(528,686,'Kelas · opsional','Contoh: TK-01',362)
b.text(142,796,'Jika memilih Asisten, kolom Kelas berubah menjadi Kode asisten pelapor.',14,MUTED)
b.button(142,852,'Kembali',126,'secondary'); b.button(688,852,'Lanjut ke kejadian',202); b.save()

b=Board('03-form-kejadian-desktop','Formulir · kejadian dan terlapor',h=1190); b.form('Ceritakan kejadian','Tuliskan fakta yang diketahui, tanpa harus mengetahui seluruh identitas.',1)
# Extend content surface beneath standard shell.
b.rect(110,264,812,840,'white',LINE); b.rect(0,980,1440,210,BG,r=0); b.rect(110,950,812,154,'white',r=0)
b.text(142,309,'Pihak yang dilaporkan',24,PINE,700)
b.rect(142,332,748,124,BG,LINE,8); b.pill(160,347,'ASISTEN',w=100); b.field(160,402,'Nama / kode asisten *','Asisten A · AST-01',710,36)
b.rect(142,472,748,124,BG,LINE,8); b.pill(160,487,'PRAKTIKAN','blue',110); b.field(160,542,'Identitas yang diketahui *','Praktikan B · kelas contoh',710,36)
b.text(142,626,'+ Tambah pihak terlapor',15,GREEN,700); b.text(454,626,'Tidak tahu identitas / tidak ada dalam daftar',14,MUTED)
b.field(142,667,'Tanggal kejadian *','01 / 12 / 2026',355); b.field(523,667,'Kategori *','Dugaan suap / imbalan',367)
b.text(142,748,'□ Tanggal merupakan perkiraan',14,MUTED)
b.field(142,788,'Lokasi / konteks praktikum *','Ruang praktikum · sesi dan modul yang diketahui',748)
b.field(142,879,'Kronologi *','Jelaskan apa, siapa, kapan, di mana, bagaimana, dan sumber informasi.',748,87)
b.button(142,1030,'Kembali',126,'secondary'); b.button(702,1030,'Lanjut ke bukti',188); b.footer(1155); b.save()

b=Board('04-form-bukti-desktop','Formulir · bukti'); b.form('Tambahkan informasi pendukung','Gambar opsional. Berikan penjelasan yang dapat diperiksa petugas.',2)
b.text(142,310,'Bukti pendukung',24,PINE,700)
b.rect(142,342,748,158,'#F8FAF7',LINE,10); b.text(394,386,'+ Pilih gambar bukti',20,GREEN,700)
b.text(279,420,'Boleh menambahkan beberapa gambar jika tersedia.',16,MUTED)
b.text(280,453,'Hindari informasi pribadi yang tidak berkaitan.',14,MUTED)
b.rect(142,522,748,104,BG,LINE,8); b.rect(158,538,74,72,'#DDE7DC',r=5); b.text(174,577,'IMG',16,GREEN,700)
b.text(252,555,'bukti-contoh.png',16,INK,700); b.text(252,584,'Gambar ilustrasi untuk presentasi',14,MUTED); b.text(820,555,'Hapus',14,'#A53730')
b.field(142,664,'Penjelasan bukti / informasi pendukung *','Jelaskan hubungan bukti dengan kejadian yang Anda laporkan.',748,99)
b.text(142,817,'Tanpa gambar? Jelaskan informasi pendukung yang diketahui.',15,MUTED)
b.button(142,852,'Kembali',126,'secondary'); b.button(690,852,'Tinjau laporan',200); b.save()

b=Board('05-tinjau-desktop','Formulir · tinjau sebelum kirim'); b.form('Periksa laporan Anda','Pastikan isi laporan sudah jelas sebelum dikirim.',3)
b.text(142,311,'Ringkasan laporan',24,PINE,700)
rows=[('Pelapor','Praktikan · tanpa identitas'),('Laboratorium','Laboratorium Demo'),('Pihak terlapor','Asisten A dan Praktikan B'),('Kejadian','01 Desember 2026 · dugaan suap / imbalan')]
for i,(label,value) in enumerate(rows):
    y=355+i*64; b.text(142,y,label,14,MUTED); b.text(142,y+25,value,16,INK,700); b.text(844,y+25,'Ubah',14,GREEN); b.line(142,y+39,890,y+39)
b.text(142,632,'Kronologi',14,MUTED); b.lines(142,663,['Contoh simulasi: pelapor mengetahui dugaan pemberian imbalan','terkait presensi praktikum. Rincian perlu diverifikasi petugas.'],16)
b.pill(142,716,'1 gambar contoh',w=160)
b.rect(142,778,18,18,'white',GREEN,3); b.lines(171,792,['Saya menyampaikan laporan dengan jujur berdasarkan informasi','yang saya ketahui.'],14,INK,21)
b.button(142,852,'Kembali',126,'secondary'); b.button(700,852,'Kirim Laporan',190); b.save()

b=Board('06-berhasil-desktop','Laporan berhasil · simpan kode'); b.header()
b.rect(340,154,760,704,'white',LINE,20); b.circle(720,231,37,'#E5F0DB'); b.text(705,244,'✓',35,GREEN,700)
b.text(469,325,'Laporan berhasil diterima',32,PINE,700)
b.lines(458,368,['Langkah berikutnya: simpan kode rahasia Anda.','Gunakan kode ini untuk memantau penanganan.'],18,MUTED,29)
b.rect(396,446,648,112,PINE,r=12); b.text(426,481,'KODE PELACAKAN · CONTOH SIMULASI',13,'#D4E4D9',700); b.text(426,525,'DEMO-7Q4M-9R2X-6W8N',28,LIME,700)
b.button(396,580,'Salin kode',180,'secondary'); b.button(594,580,'Unduh kode',180,'secondary')
b.lines(396,676,['Siapa pun yang memiliki kode dapat mengakses laporan ini.','Jangan bagikan kode. Untuk laporan anonim, kode yang hilang','tidak bisa dipulihkan melalui identitas pelapor.'],16,MUTED)
b.button(396,768,'Lacak Laporan',200); b.text(620,798,'Kembali ke beranda',15,GREEN,700); b.footer(); b.save()

b=Board('07-lacak-masuk-desktop','Pelacakan · masukkan kode'); b.header()
b.rect(320,190,800,570,'white',LINE,18); b.text(372,270,'Ikuti perkembangan laporan.',32,PINE,700)
b.lines(372,315,['Masukkan kode rahasia yang Anda simpan setelah mengirim laporan.','Tidak perlu login atau mencantumkan identitas.'],16)
b.field(372,408,'Kode pelacakan rahasia','Masukkan kode Anda',696); b.button(372,510,'Lacak Laporan',696)
b.line(372,600,1068,600); b.text(372,642,'Kode tidak dapat ditemukan?',18,PINE,700)
b.lines(372,680,['Periksa kembali kode yang disalin. Jangan membagikan kode kepada','pihak lain. Kode laporan anonim yang hilang tidak dapat dipulihkan.'],15)
b.footer(); b.save()

b=Board('08-pelacakan-detail-desktop','Pelacakan · status dan klarifikasi'); b.header()
b.text(76,144,'Perkembangan laporan',32,PINE,700); b.text(76,180,'Laboratorium Demo · Dugaan suap / imbalan · Data simulasi',16,MUTED)
b.pill(1140,126,'Perlu informasi','amber',190)
b.rect(76,220,390,650,'white',LINE); b.text(102,265,'Riwayat penanganan',22,PINE,700)
for i,(t,desc) in enumerate([('Diterima','01 Des · 09.10'),('Diverifikasi','01 Des · 11.20'),('Perlu informasi','02 Des · 08.30')]):
    y=322+i*116
    if i<2: b.line(115,y+8,115,y+103)
    b.circle(115,y,8,GREEN if i<2 else '#BE842A'); b.text(140,y+5,t,18,INK,700); b.text(140,y+34,desc,14,MUTED)
b.lines(102,710,['Petugas sedang menunggu','keterangan tambahan dari Anda.','','Status selesai berarti proses','penanganan telah ditutup.'],15)
b.rect(494,220,850,650,'white',LINE); b.text(522,265,'Komunikasi dengan petugas',22,PINE,700)
b.rect(522,297,794,142,'#EDF3ED',r=10); b.text(546,329,'Administrator Lab · 02 Des, 08.30',14,GREEN,700)
b.lines(546,366,['Mohon tambahkan sesi praktikum dan jelaskan bagaimana Anda','mengetahui dugaan kejadian tersebut. Jika ada, lampirkan bukti','tambahan yang berkaitan.'],16)
b.field(522,488,'Jawaban Anda','Tulis keterangan tambahan…',794,141)
b.button(522,677,'+ Tambah gambar',190,'secondary'); b.button(1094,677,'Kirim jawaban',222)
b.lines(522,774,['Percakapan ini hanya untuk pelapor dan petugas yang berwenang.','Catatan internal petugas tidak ditampilkan di halaman ini.'],14)
b.text(76,923,'Lihat ringkasan laporan dan bukti yang sudah dikirim',16,GREEN,700); b.footer(); b.save()

b=Board('09-login-petugas-desktop','Portal petugas · login'); b.header()
b.rect(54,125,620,790,PINE,r=20)
b.lines(104,355,['Periksa laporan.','Catat penanganannya.'],36,'white',49,700)
b.lines(104,490,['Portal untuk administrator, Divisi Inti,','dan dosen pembina laboratorium.','','Gunakan akun pribadi agar setiap','tindakan tercatat dengan jelas.'],20,'#D5E5DB',33)
b.pill(104,797,'AKUN DEMONSTRASI','amber',202)
b.rect(724,206,660,614,'white',LINE,18); b.text(768,277,'Masuk ke portal petugas',29,PINE,700)
b.text(768,316,'Akses ditentukan oleh peran dan laboratorium Anda.',16,MUTED)
b.field(768,387,'Email akun petugas','petugas@example.test',572); b.field(768,491,'Password','••••••••••••',572)
b.text(1199,534,'Tampilkan',13,GREEN); b.button(768,603,'Masuk',572)
b.lines(768,706,['Butuh akses? Hubungi administrator laboratorium.','Pelapor dapat melacak laporan tanpa akun petugas.'],15); b.footer(); b.save()

def dashboard(name,title,role):
    b=Board(name,title); b.sidebar(role); b.text(290,143,'Ringkasan penanganan',30,PINE,700)
    b.text(290,180,'Pantau laporan dan tentukan langkah berikutnya.',16,MUTED)
    b.rect(290,216,1112,125,'#E7F0E6',r=10)
    b.text(314,256,'Periksa kelengkapan sebelum meneruskan laporan.' if role=='Administrator' else 'Tentukan langkah berikutnya untuk setiap kasus.',24,PINE,700)
    b.text(314,294,'Identifikasi pihak terlapor dan periksa jalur konflik kepentingan.' if role=='Administrator' else 'Koordinator, wakil, sekretaris, dan bendahara memantau kasus yang diizinkan.',16,MUTED)
    b.text(290,395,'Laporan yang dapat Anda akses',23,PINE,700)
    b.rect(290,423,1112,58,'white',LINE,8); b.text(312,459,'Cari nomor atau ringkasan laporan…',15,MUTED); b.text(1145,459,'Status: Semua',15,GREEN,700)
    b.rect(290,505,1112,345,'white',LINE)
    for x,label in [(312,'LAPORAN'),(760,'STATUS'),(968,'PENANGGUNG JAWAB'),(1266,'AKSI')]: b.text(x,541,label,12,MUTED,700)
    items=[('SIM-001','Dugaan manipulasi presensi','Diverifikasi','blue','Belum ditugaskan'),('SIM-002','Dugaan pemberian imbalan','Perlu informasi','amber','Koordinator Demo'),('SIM-003','Dugaan manipulasi nilai','Ditindaklanjuti','green','Wakil Demo')]
    for i,(code,desc,status,tone,person) in enumerate(items):
        y=579+i*91; b.line(310,y-22,1380,y-22); b.text(312,y,code,14,GREEN,700); b.text(312,y+27,desc,16,INK); b.pill(760,y-4,status,tone,170); b.text(968,y+16,person,14,MUTED); b.text(1266,y+16,'Buka',15,GREEN,700)
    b.text(290,900,'Laporan pada daftar ini adalah contoh untuk presentasi, bukan kasus nyata.',14,MUTED)
    b.text(290,934,'Daftar hanya memuat kasus yang dapat diakses oleh akun ini.',14,MUTED)
    b.save()
dashboard('10-dashboard-admin-desktop','Administrator · dashboard','Administrator')
dashboard('11-dashboard-inti-desktop','Divisi Inti · dashboard','Divisi Inti')

def detail(name,title,role,escalation=False):
    b=Board(name,title,h=1120); b.sidebar(role,'Laporan')
    b.text(290,132,'Laporan SIM-004' if escalation else 'Laporan SIM-002',30,PINE,700); b.text(290,168,'Dugaan pemberian imbalan · Laboratorium Demo',16,MUTED)
    b.pill(1211,112,'Ditindaklanjuti',w=190)
    b.rect(290,197,1112,62,'#FFF0D5' if escalation else '#E7F0E6',r=9)
    b.text(312,235,'Eskalasi: anggota Divisi Inti menjadi terlapor. Penanganan oleh pembina.' if escalation else 'Data simulasi. Setiap tindakan dicatat atas nama akun petugas yang menjalankannya.',16,'#84530C' if escalation else GREEN,700)
    b.rect(290,285,737,730,'white',LINE); b.text(316,326,'Kronologi dan bukti',23,PINE,700)
    b.text(316,372,'Pihak yang dilaporkan',14,MUTED); b.text(316,402,'Anggota Inti A dan Praktikan B' if escalation else 'Asisten A dan Praktikan B',18,INK,700)
    b.text(316,448,'01 Desember 2026 · Ruang praktikum demo',15,MUTED)
    b.lines(316,494,['Contoh simulasi: pelapor mengetahui dugaan pemberian','imbalan terkait pencatatan presensi. Informasi ini perlu','diperiksa melalui bukti dan klarifikasi pihak terkait.'],17)
    b.pill(316,591,'1 gambar contoh','gray',168); b.text(510,612,'Lihat bukti',15,GREEN,700)
    b.line(316,651,1000,651); b.text(316,692,'Pesan untuk pelapor',17,GREEN,700); b.text(556,692,'Catatan internal',17,MUTED)
    b.field(316,739,'Pesan ini dapat dibaca pelapor','Tulis permintaan klarifikasi…',683,123)
    b.button(805,919,'Kirim pesan',194)
    b.rect(1051,285,351,730,'white',LINE); b.text(1075,328,'Penanganan',23,PINE,700)
    b.text(1075,379,'Penanggung jawab utama',14,MUTED); b.text(1075,411,'Pembina Demo' if escalation else 'Koordinator Demo',19,INK,700)
    b.text(1075,459,'Pelapor',14,MUTED); b.text(1075,490,'Praktikan · tanpa identitas',16,INK)
    b.line(1075,526,1378,526); b.text(1075,568,'Tindakan berikutnya',17,PINE,700)
    b.button(1075,596,'Minta informasi',303,'secondary'); b.button(1075,660,'Catat tindak lanjut',303,'secondary'); b.button(1075,724,'Selesaikan penanganan',303)
    b.lines(1075,826,['Penutupan membutuhkan hasil','atau alasan yang jelas.','','Catatan internal tidak otomatis','dibagikan kepada pelapor.'],14,MUTED,23)
    b.save()
detail('12-detail-penanganan-desktop','Divisi Inti · detail penanganan','Divisi Inti')
detail('13-eskalasi-pembina-desktop','Pembina · kasus eskalasi','Dosen Pembina',True)

# Reusable states board
b=Board('14-komponen-status','Komponen · status dan keadaan',h=1150)
b.text(56,70,'Sistem komponen LaporLab',38,PINE,700); b.text(56,108,'Fondasi desain · Desktop dan mobile · Data simulasi',17,MUTED)
for i,(c,label) in enumerate([(PINE,'Utama'),(GREEN,'Aksi'),(LIME,'Aksen'),(BG,'Latar'),(MUTED,'Teks pendukung')]):
    x=56+i*270; b.rect(x,144,246,88,c,LINE); b.text(x,261,label+' · '+c,15,INK,700)
b.text(56,321,'Status laporan',23,PINE,700)
for i,(s,t) in enumerate([('Diterima','gray'),('Diverifikasi','blue'),('Perlu informasi','amber'),('Ditindaklanjuti','green'),('Selesai','green'),('Ditutup','gray')]): b.pill(56+i*225,344,s,t,203)
b.rect(56,420,636,265,'white',LINE); b.text(82,462,'Validasi isian',23,PINE,700); b.field(82,506,'Kronologi *','',584,62); b.text(82,616,'Jelaskan kronologi sebelum melanjutkan.',15,'#B42318'); b.text(82,649,'Fokus keyboard harus terlihat pada setiap kontrol.',14,MUTED)
b.rect(720,420,664,265,'white',LINE); b.text(746,462,'Belum ada laporan',23,PINE,700); b.lines(746,506,['Laporan yang dapat Anda akses akan tampil di sini.','Tidak ada data kasus yang perlu ditangani saat ini.'],16); b.button(746,588,'Muat ulang',165,'secondary')
b.rect(56,715,636,355,'white',LINE); b.text(82,760,'Selesaikan penanganan?',25,PINE,700); b.lines(82,800,['Hasil berikut akan dapat dibaca pelapor.','Pastikan informasi yang dibagikan sesuai kewenangan.'],15); b.field(82,874,'Hasil penanganan *','Tuliskan hasil atau alasan…',584,65); b.button(82,996,'Batal',125,'secondary'); b.button(404,996,'Simpan hasil',262)
b.rect(720,715,664,355,'white',LINE); b.text(746,760,'Pembina belum ditetapkan',25,PINE,700); b.lines(746,806,['Kasus ini membutuhkan pembina yang berwenang.','Laporan belum diteruskan. Hubungi pengelola untuk','menetapkan jalur penanganan yang sesuai.'],16); b.pill(746,924,'Perlu konfigurasi','amber',174); b.text(746,1018,'Akses tidak tersedia: tampilkan pesan umum tanpa detail kasus.',14,MUTED); b.save()

def mobile(name,title,h=1100):
    b=Board(name,title,390,h); b.rect(0,0,390,72,'white',r=0); b.text(20,44,'LaporLab',25,PINE,700); b.button(290,12,'Menu',80,'secondary'); return b
b=mobile('15-beranda-mobile','Beranda · mobile',1160)
b.text(20,108,'Demonstrasi · Gunakan data contoh',14,MUTED)
b.lines(20,171,['Laporkan dugaan','pelanggaran','integritas praktikum.'],31,PINE,40,700)
b.lines(20,304,['Untuk praktikan dan asisten.','Identitas pelapor tidak wajib diisi.'],16,MUTED,26)
b.button(20,365,'Buat laporan',350)
b.rect(16,451,358,238,'white',LINE,10); b.text(36,493,'Sudah mengirim laporan?',23,PINE,700)
b.lines(36,532,['Gunakan kode rahasia untuk melihat','status dan menjawab petugas.'],16,MUTED,25); b.button(36,611,'Lacak laporan',318,'secondary')
b.text(20,747,'Siapkan informasi kejadian',23,PINE,700)
b.lines(20,789,['Lab dan waktu kejadian.','Pihak terlapor yang diketahui.','Kronologi dan informasi pendukung.'],16,MUTED,30)
b.lines(20,917,['Gambar bukti opsional.','Jelaskan hubungannya dengan kejadian.'],15,MUTED,25); b.button(20,994,'Baca panduan',350,'secondary')
b.text(20,1119,'Prototipe · Belum menerima laporan nyata',13,MUTED); b.save()

b=mobile('16-form-mobile','Formulir · mobile',1190); b.text(20,119,'Buat laporan',29,PINE,700); b.text(20,153,'Langkah 1 dari 4 · Pelapor',15,GREEN,700)
for i in range(4): b.rect(20+i*90,174,78,5,GREEN if i==0 else LINE,r=2)
b.rect(16,205,358,830,'white',LINE); b.field(34,245,'Laboratorium *','Laboratorium Demo',322)
b.text(34,344,'Anda melapor sebagai *',14,INK,700)
for i,(label,selected) in enumerate([('Praktikan',True),('Asisten Laboratorium',False)]):
    y=367+i*73; b.rect(34,y,322,58,'#EDF6EC' if selected else 'white',GREEN if selected else CONTROL,8); b.circle(55,y+29,7,GREEN if selected else CONTROL); b.text(77,y+35,label,17,PINE,700)
b.rect(34,528,322,103,BG,r=8); b.lines(50,557,['Identitas tidak wajib diisi.','Kosongkan jika ingin melapor','secara anonim.'],15,MUTED,24)
b.field(34,679,'Nama pelapor · opsional','Nama Anda',322); b.field(34,782,'Kelas · opsional','Contoh: TK-01',322)
b.lines(34,906,['Untuk Asisten, kolom Kelas berubah','menjadi Kode asisten pelapor.'],14,MUTED,23)
b.button(20,1064,'Lanjut ke kejadian',350); b.text(20,1153,'Mode demonstrasi · Gunakan data contoh',13,MUTED); b.save()

b=mobile('17-pelacakan-mobile','Pelacakan · mobile',1140); b.text(20,119,'Laporan Anda',29,PINE,700); b.pill(20,140,'Perlu informasi','amber',168)
b.rect(16,194,358,232,'white',LINE); b.text(34,231,'Riwayat penanganan',21,PINE,700)
for i,label in enumerate(['Diterima · 01 Des, 09.10','Diverifikasi · 01 Des, 11.20','Perlu informasi · 02 Des, 08.30']):
    y=272+i*55; b.circle(41,y,6,GREEN if i<2 else '#BE842A'); b.text(59,y+5,label,14,INK)
b.rect(16,446,358,555,'white',LINE); b.text(34,486,'Pesan petugas',21,PINE,700)
b.rect(34,510,322,157,'#EDF3ED',r=8); b.text(50,541,'Administrator Lab',14,GREEN,700); b.lines(50,578,['Mohon tambahkan sesi praktikum','dan jelaskan bagaimana Anda','mengetahui kejadian tersebut.'],15,MUTED,25)
b.field(34,712,'Jawaban Anda','Tulis keterangan tambahan…',322,103); b.button(34,851,'Tambah gambar',322,'secondary'); b.button(34,917,'Kirim jawaban',322)
b.lines(20,1042,['Data simulasi. Pesan hanya untuk pelapor','dan petugas yang berwenang.'],14,MUTED,24); b.save()

b=mobile('18-dashboard-mobile','Divisi Inti · mobile',1230); b.text(20,116,'Portal Divisi Inti',28,PINE,700); b.text(20,151,'Laboratorium Demo · Akun simulasi',14,MUTED)
b.rect(16,179,358,109,'#E7F0E6',r=8); b.lines(34,212,['Tentukan langkah berikutnya.','Setiap laporan memiliki satu petugas','penanggung jawab utama.'],15,MUTED,25)
b.text(20,342,'Laporan yang dapat diakses',22,PINE,700)
for i,(code,label,status,tone) in enumerate([('SIM-001','Manipulasi presensi','Diverifikasi','blue'),('SIM-002','Pemberian imbalan','Perlu informasi','amber'),('SIM-003','Manipulasi nilai','Ditindaklanjuti','green')]):
    y=368+i*263; b.rect(16,y,358,245,'white',LINE); b.text(34,y+32,code,14,GREEN,700); b.text(34,y+65,label,20,PINE,700); b.pill(34,y+88,status,tone,170); b.text(34,y+153,'Penanggung jawab: Koordinator Demo',14,MUTED); b.button(34,y+177,'Buka laporan',322,'secondary')
b.text(20,1199,'Seluruh data merupakan simulasi.',14,MUTED); b.save()

b=Board('19-verifikasi-admin-desktop','Administrator · verifikasi laporan'); b.sidebar('Administrator','Laporan')
b.text(290,140,'Verifikasi laporan SIM-001',30,PINE,700); b.text(290,177,'Periksa kelengkapan sebelum meneruskan penanganan.',16,MUTED)
b.rect(290,218,710,677,'white',LINE); b.text(316,262,'Informasi laporan',24,PINE,700)
for i,(k,v) in enumerate([('Pelapor','Praktikan · tanpa identitas'),('Pihak yang dilaporkan','Asisten A dan Praktikan B'),('Kejadian','01 Des 2026 · Laboratorium Demo'),('Kategori','Dugaan manipulasi presensi')]):
    y=311+i*77; b.text(316,y,k,14,MUTED); b.text(316,y+30,v,17,INK,700); b.line(316,y+48,974,y+48)
b.text(316,650,'Kronologi',16,PINE,700); b.lines(316,687,['Contoh simulasi: dugaan pencatatan kehadiran tanpa','mengikuti sesi praktikum. Petugas perlu memeriksa','konteks dan informasi pendukung yang disampaikan.'],16)
b.pill(316,798,'1 gambar contoh',w=164); b.text(504,819,'Lihat bukti',15,GREEN,700)
b.rect(1024,218,378,677,'white',LINE); b.text(1048,262,'Pemeriksaan awal',23,PINE,700)
b.lines(1048,312,['□ Identitas / pengenal terlapor jelas','□ Waktu dan konteks cukup jelas','□ Kronologi dapat dipahami','□ Informasi pendukung dapat diperiksa'],14,MUTED,42)
b.rect(1048,493,330,94,'#FFF0D5',r=8); b.lines(1064,522,['Ada anggota inti yang dilaporkan?','Wajib diteruskan ke pembina,','bukan ditangani Divisi Inti.'],14,'#84530C',23)
b.button(1048,622,'Minta informasi',330,'secondary'); b.button(1048,685,'Teruskan penanganan',330)
b.text(1048,789,'Tutup administratif',15,'#A53730',700); b.lines(1048,824,['Untuk duplikat / di luar lingkup.','Alasan wajib dicatat.'],14)
b.text(290,949,'Kelengkapan bukan bukti bahwa dugaan terbukti. Pemeriksaan substansi dilakukan pada tahap penanganan.',15,MUTED); b.save()

b=Board('20-anggota-admin-desktop','Administrator · anggota dan akun'); b.sidebar('Administrator','Anggota & akun')
b.text(290,140,'Anggota & akun',30,PINE,700); b.text(290,177,'Kelola anggota Laboratorium Demo sesuai kewenangan akun Anda.',16,MUTED)
b.button(1170,116,'Tambah anggota',232)
b.rect(290,219,1112,66,'#E7F0E6',r=9); b.lines(312,245,['Jabatan koordinator, wakil, sekretaris, dan bendahara menggunakan peran Divisi Inti.','Hak mengelola akun tidak memberikan akses otomatis ke semua kasus.'],15,GREEN,23)
b.rect(290,321,1112,478,'white',LINE)
for x,label in [(314,'NAMA ANGGOTA'),(670,'PERAN'),(922,'JABATAN'),(1212,'STATUS')]: b.text(x,360,label,13,MUTED,700)
for i,(name,role,position) in enumerate([('Petugas Demo','Administrator','Admin'),('Anggota Inti A','Divisi Inti','Koordinator'),('Anggota Inti B','Divisi Inti','Wakil koordinator'),('Anggota Inti C','Divisi Inti','Sekretaris'),('Pembina Demo','Dosen Pembina','Pembina')]):
    y=411+i*77; b.line(312,y-25,1378,y-25); b.text(314,y,name,17,INK,700); b.text(670,y,role,15,MUTED); b.text(922,y,position,15,MUTED); b.pill(1212,y-20,'Aktif',w=112)
b.lines(290,855,['Daftar ini merupakan data simulasi. Semua petugas menggunakan akun masing-masing.','Perubahan peran dan status aktif dicatat dalam riwayat aktivitas.'],16); b.save()

b=Board('21-dashboard-pembina-desktop','Pembina · dashboard eskalasi'); b.sidebar('Dosen Pembina')
b.text(290,140,'Laporan eskalasi',30,PINE,700); b.text(290,180,'Penanganan oleh pembina untuk kasus konflik kepentingan.',16,MUTED)
b.rect(290,222,1112,100,PINE,r=12); b.text(316,261,'Akses terbatas pada pembina dan petugas netral yang ditunjuk.',20,'white',700); b.text(316,295,'Anggota yang menjadi terlapor tidak dapat mengakses detail kasus melalui akun petugasnya.',15,'#DDE9E1')
b.rect(290,360,1112,237,'white',LINE); b.pill(316,383,'Perlu ditangani','amber',174); b.text(316,446,'SIM-004 · Dugaan pemberian imbalan',24,PINE,700)
b.text(316,485,'Alasan eskalasi: anggota Divisi Inti tercantum sebagai pihak terlapor.',16,MUTED); b.text(316,532,'Laboratorium Demo · Data simulasi',14,MUTED); b.button(1157,507,'Buka laporan',219)
b.text(290,661,'Riwayat tindakan dan hasil tetap dicatat atas nama akun yang melakukan penanganan.',16,MUTED); b.save()

b=Board('22-panduan-desktop','Panduan pelaporan · desktop'); b.header('Panduan'); b.text(76,153,'Laporan yang jelas membantu penanganan.',36,PINE,700); b.text(76,198,'Panduan sebelum membuat laporan integritas praktikum.',18,MUTED)
for i,(title,lines) in enumerate([('Apa yang dapat dilaporkan?',['Dugaan suap / imbalan, manipulasi presensi, manipulasi nilai,','dan pelanggaran integritas praktikum lainnya.']),('Bagaimana menulis kronologi?',['Jelaskan apa, siapa, kapan, di mana, bagaimana, dan sumber informasi.','Bedakan pengalaman langsung dengan informasi dari orang lain.']),('Apakah harus mencantumkan identitas?',['Tidak. Nama, kode asisten pelapor, dan kelas bersifat opsional.','Identitas yang diisi hanya untuk petugas yang berwenang.']),('Bagaimana menyertakan bukti?',['Gambar opsional. Berikan informasi pendukung yang jelas.','Hindari menyertakan informasi pribadi yang tidak berkaitan.'])]):
    y=245+i*151; b.rect(76,y,832,132,'white',LINE); b.text(102,y+38,title,23,PINE,700); b.lines(102,y+75,lines,16,MUTED,26)
b.rect(940,245,404,456,PINE); b.text(966,295,'Simpan kode rahasia.',26,'white',700); b.lines(966,340,['Kode diberikan setelah laporan','berhasil dikirim. Gunakan untuk','melacak status dan menjawab','klarifikasi petugas.','','Jangan bagikan kode. Untuk laporan','anonim, kode yang hilang tidak','dapat dipulihkan melalui identitas.'],16,'#DDE9E1',29)
b.rect(966,627,352,48,LIME,r=8); b.text(1058,658,'Buat Laporan',16,PINE,700); b.footer(); b.save()

b=Board('23-keadaan-pelaporan','Pelaporan · keadaan gagal dan klarifikasi',h=1150)
b.text(56,70,'Keadaan pelaporan',34,PINE,700); b.text(56,109,'Spesifikasi statis untuk implementasi · Gunakan teks yang menjelaskan tindakan berikutnya.',16,MUTED)
states=[('Identitas terlapor belum diketahui',['Pilih “Tidak tahu identitas lengkap”.','Jelaskan ciri atau konteks yang dapat diperiksa.','Nama bukan syarat jika Anda belum mengetahuinya.'],'Lanjutkan dengan keterangan'),('Unggahan belum berhasil',['Gambar belum terlampir pada laporan.','Isian kronologi tetap ada. Pilih ulang berkas','atau lanjutkan dengan informasi pendukung.'],'Pilih ulang gambar'),('Pengiriman belum terkonfirmasi',['Jangan kirim laporan baru. Periksa kembali','hasil pengiriman untuk menghindari duplikat.','Pertahankan isian sampai hasilnya diketahui.'],'Periksa hasil pengiriman'),('Kode tidak ditemukan',['Periksa kode yang Anda simpan.','Jangan menampilkan nama atau informasi kasus','ketika kode tidak cocok.'],'Periksa kode kembali'),('Salinan kode tidak berhasil',['Pilih teks kode lalu salin secara manual,','atau unduh catatan kode.','Jangan menutup halaman sebelum menyimpannya.'],'Unduh kode'),('Jawaban tersimpan',['Keterangan tambahan telah diterima.','Petugas akan melanjutkan pemeriksaan.','Lihat pembaruan melalui kode yang sama.'],'Lihat perkembangan')]
for i,(title,lines,cta) in enumerate(states):
    x=56+(i%2)*676; y=152+(i//2)*312; b.rect(x,y,652,284,'white',LINE); b.text(x+24,y+42,title,23,PINE,700); b.lines(x+24,y+89,lines,16,MUTED,27); b.button(x+24,y+208,cta,604,'secondary')
b.save()

b=Board('24-keadaan-data-petugas','Petugas · kosong, memuat, gagal',h=1150)
b.text(56,70,'Daftar laporan dalam setiap keadaan',34,PINE,700)
states=[('Belum ada laporan',['Kasus yang dapat Anda akses akan tampil di sini.','Tidak perlu menampilkan angka atau grafik pengganti.'],'Muat ulang'),('Sedang memuat laporan',['Permintaan sedang diproses.','Jangan tampilkan angka nol sebelum data diterima.'],'Memuat…'),('Daftar belum dapat dimuat',['Periksa koneksi, lalu coba lagi.','Jangan menyimpulkan bahwa tidak ada laporan.'],'Coba lagi'),('Sesi petugas berakhir',['Masuk kembali untuk membuka portal.','Jangan tampilkan rincian kasus pada pesan ini.'],'Masuk kembali'),('Akses tidak tersedia',['Laporan tidak dapat dibuka melalui akun ini.','Jangan menyebut pihak terlapor atau alasan konflik','kepentingan kepada akun yang tidak berwenang.'],'Kembali ke ringkasan'),('Tidak ada hasil pencarian',['Tidak ada laporan yang cocok dengan filter ini.','Coba hapus filter untuk melihat kasus yang diizinkan.'],'Hapus filter')]
for i,(title,lines,cta) in enumerate(states):
    x=56+(i%2)*676; y=135+(i//2)*317; b.rect(x,y,652,290,'white',LINE); b.text(x+24,y+43,title,24,PINE,700); b.lines(x+24,y+94,lines,16,MUTED,28)
    if cta=='Memuat…':
        b.rect(x+24,y+211,604,48,'#E2E9E4',r=8); b.text(x+42,y+241,cta,15,MUTED,700); b.text(x+24,y+196,'Tindakan dinonaktifkan selama permintaan berlangsung.',14,MUTED)
    else: b.button(x+24,y+211,cta,604,'secondary')
b.save()

b=mobile('25-menu-mobile','Navigasi · mobile',780); b.text(20,119,'Navigasi pelapor',27,PINE,700)
for i,label in enumerate(['Beranda','Buat laporan','Lacak laporan','Panduan','Portal petugas']): b.button(20,156+i*75,label,350,'secondary')
b.lines(20,591,['Menu dibuka dari tombol Menu.','Escape menutup dan mengembalikan','fokus ke tombol pembuka.'],15,MUTED,27); b.button(20,696,'Tutup menu',350); b.save()

b=mobile('26-kejadian-mobile','Formulir · kejadian mobile',1550); b.text(20,119,'Ceritakan kejadian',28,PINE,700); b.text(20,156,'Langkah 2 dari 4 · Kejadian',15,GREEN,700)
b.rect(16,190,358,340,'white',LINE); b.text(34,229,'Pihak yang dilaporkan',22,PINE,700)
b.field(34,273,'Jenis pihak *','Asisten',322); b.field(34,369,'Nama / kode, jika diketahui','Asisten A · contoh simulasi',322)
b.button(34,457,'Tidak tahu / tidak ada di daftar',322,'secondary'); b.button(20,550,'Tambah pihak terlapor',350,'secondary')
b.field(20,646,'Tanggal kejadian *','01 / 12 / 2026',350); b.rect(20,724,20,20,'white',CONTROL,3); b.text(54,740,'Tanggal merupakan perkiraan',15,MUTED)
b.field(20,804,'Kategori *','Dugaan suap / imbalan',350); b.field(20,906,'Lokasi / konteks praktikum *','Sesi dan ruang yang diketahui',350)
b.text(20,1014,'Kronologi *',14,INK,700); b.lines(20,1048,['Apa, siapa, kapan, di mana, bagaimana,','dan dari mana Anda mengetahui kejadian.'],15,MUTED,25)
b.rect(20,1096,350,170,'white',CONTROL,8); b.text(36,1128,'Ceritakan kejadian yang diketahui…',15,MUTED)
b.button(20,1313,'Lanjut ke bukti',350); b.button(20,1380,'Kembali',350,'secondary'); b.text(20,1506,'Isian tetap ada ketika kembali ke langkah sebelumnya.',13,MUTED); b.save()

b=mobile('27-bukti-mobile','Formulir · bukti mobile',1080); b.text(20,119,'Bukti pendukung',28,PINE,700); b.text(20,156,'Langkah 3 dari 4 · Bukti',15,GREEN,700)
b.lines(20,211,['Gambar opsional. Jelaskan informasi','pendukung yang dapat diperiksa petugas.'],16,MUTED,27); b.button(20,289,'Pilih gambar',350,'secondary')
b.rect(16,365,358,167,'white',LINE); b.text(34,404,'bukti-contoh.png',18,PINE,700); b.text(34,437,'Lampiran simulasi',14,MUTED); b.button(34,463,'Hapus lampiran',322,'secondary')
b.field(20,589,'Penjelasan / informasi pendukung *','Jelaskan kaitannya dengan kejadian…',350,150)
b.lines(20,802,['Jangan sertakan informasi pribadi','yang tidak berkaitan dengan kejadian.'],15,MUTED,25)
b.button(20,890,'Tinjau laporan',350); b.button(20,955,'Kembali',350,'secondary'); b.save()

b=mobile('28-tinjau-mobile','Formulir · tinjau mobile',1230); b.text(20,119,'Periksa laporan',28,PINE,700); b.text(20,156,'Langkah 4 dari 4 · Tinjau',15,GREEN,700)
for i,(label,lines) in enumerate([('Pelapor',['Praktikan · tanpa identitas']),('Kejadian',['Asisten A dan Praktikan B','01 Des 2026 · Laboratorium Demo']),('Informasi pendukung',['Kronologi dan satu gambar contoh'])]):
    y=193+i*217; b.rect(16,y,358,194,'white',LINE); b.text(34,y+35,label,19,PINE,700); b.lines(34,y+73,lines,15,MUTED,25); b.button(34,y+128,'Ubah '+label.lower(),322,'secondary')
b.rect(20,872,20,20,'white',CONTROL,3); b.lines(54,889,['Saya menyampaikan laporan dengan','jujur berdasarkan informasi yang','saya ketahui.'],15,INK,24)
b.button(20,1002,'Kirim laporan',350); b.button(20,1067,'Kembali',350,'secondary'); b.text(20,1180,'Kirim hanya setelah pernyataan disetujui.',14,MUTED); b.save()

b=mobile('29-berhasil-mobile','Laporan berhasil · mobile',1030); b.text(20,130,'Laporan diterima',29,PINE,700)
b.lines(20,177,['Simpan kode rahasia sebelum','menutup halaman ini.'],17,MUTED,28)
b.rect(16,258,358,140,PINE,r=10); b.text(36,294,'Kode contoh untuk demonstrasi',14,'white'); b.lines(36,340,['DEMO-7Q4M-','9R2X-6W8N'],26,LIME,34,700)
b.button(20,435,'Salin kode',350,'secondary'); b.button(20,500,'Unduh kode',350,'secondary')
b.lines(20,614,['Siapa pun yang memiliki kode ini','dapat mengakses laporan. Jangan bagikan.','','Kode laporan anonim yang hilang','tidak dapat dipulihkan melalui identitas.'],15,MUTED,27)
b.button(20,809,'Lacak laporan',350); b.button(20,875,'Kembali ke beranda',350,'secondary'); b.save()

b=mobile('30-lacak-masuk-mobile','Pelacakan · masukkan kode mobile',900); b.text(20,130,'Lacak laporan',29,PINE,700)
b.lines(20,178,['Masukkan kode yang disimpan setelah','mengirim laporan. Tidak perlu login.'],16,MUTED,27)
b.field(20,292,'Kode pelacakan rahasia','Kode laporan Anda',350); b.button(20,396,'Lacak laporan',350)
b.rect(16,490,358,180,'#FFF0D5',r=10); b.text(34,531,'Contoh keadaan kode tidak valid',18,'#84530C',700); b.lines(34,574,['Kode belum ditemukan. Periksa kembali','kode yang Anda simpan dan coba lagi.','Informasi laporan lain tidak ditampilkan.'],15,'#84530C',25)
b.button(20,737,'Kembali ke beranda',350,'secondary'); b.save()

(OUT/'manifest.json').write_text(json.dumps(BOARDS,ensure_ascii=False,indent=2),encoding='utf-8')
cards=''.join(f'<article id="screen-{i}"><h2>{escape(v["title"])}</h2><a class="preview" href="{v["file"]}" aria-label="Buka {escape(v["title"])} ukuran penuh"><img src="{v["file"]}" width="{v["width"]}" height="{v["height"]}" alt="{escape(v["title"])}" loading="lazy"></a><a class="download" href="{v["file"]}" download>Unduh SVG: {escape(v["title"])}</a></article>' for i,v in enumerate(BOARDS))
gallery='''<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>LaporLab · Paket UI/UX</title><style>
*{box-sizing:border-box}body{margin:0;background:#edf2ed;color:#173c35;font:16px/1.6 system-ui,sans-serif}header{padding:40px 5vw;background:#173c35;color:white}h1{font-size:clamp(28px,4vw,42px);margin:0}header p{max-width:850px}main{padding:32px 5vw;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px}article{min-width:0;background:white;padding:20px;border:1px solid #dbe5df;border-radius:12px}h2{font-size:20px;overflow-wrap:anywhere}img{display:block;width:100%;height:480px;object-fit:contain;object-position:top;background:#f3f6f3}.download{display:block;min-height:44px;padding:12px 0;margin-top:8px;color:#17624f;overflow-wrap:anywhere}a[href]{cursor:pointer;text-underline-offset:4px}.preview{display:block}a:hover{text-decoration-thickness:3px}a:active{box-shadow:inset 0 0 0 2px currentColor}a:focus-visible{outline:3px solid #17624f;outline-offset:4px}header a{color:#d8f491;display:inline-flex;align-items:center;min-height:44px;margin-right:24px}header a:focus-visible{outline-color:#d8f491}footer{padding:24px 5vw}.skip{position:absolute;left:8px;top:-100px;background:#173c35;color:white;padding:12px;z-index:1}.skip:focus{top:8px}@media(max-width:800px){main{grid-template-columns:1fr;gap:20px}header{padding:24px}img{height:auto}article{padding:14px}}
</style><a class="skip" href="#screens">Langsung ke layar desain</a><header><p>Kelompok 5 · Program SAKSI</p><h1>LaporLab: desain UI/UX</h1><p>Revisi selama pengembangan. Layar pelapor, portal petugas, komponen, dan variasi mobile dapat dibuka satu per satu. Semua kontrol di dalam SVG merupakan gambar statis, belum dapat dioperasikan.</p><p>Impor SVG ke Figma untuk menyunting bentuk dan teks. Auto Layout serta koneksi prototipe belum dibuat.</p><nav aria-label="Berkas desain"><a href="laporlab-ui-ux-svg.zip" download>Unduh paket SVG</a><a href="IMPORT-FIGMA.txt">Panduan impor dan alur</a></nav></header><main id="screens">'''+cards+'</main><footer>Draft UI/UX dengan data simulasi. Belum menerima laporan sungguhan.</footer></html>'
(OUT/'index.html').write_text(gallery,encoding='utf-8')
instructions='''# Paket desain LaporLab

30 artboard SVG: 20 desktop/komponen dan 10 mobile. Buka index.html untuk meninjau semuanya. Revisi anti-slop tanggal 6 Desember 2026; seluruh kontrol di dalam artboard tetap berupa gambar statis.

Impor ke Figma: ekstrak ZIP, buka file desain Figma, lalu seret berkas SVG pilihan ke kanvas. Bentuk dan teks menggunakan elemen SVG, bukan gambar raster. Periksa font dan ukuran setelah impor. Tidak ada file .fig atau tautan Figma yang dibuat oleh generator ini. SVG tidak otomatis membawa Auto Layout, komponen reusable, atau prototipe interaktif.

Alur prototipe yang perlu dihubungkan di Figma:
01 Buat Laporan → 02 → 03 → 04 → 05 → 06 → 08.
01 Lacak Laporan → 07 → 08.
01 Portal Petugas → 09 → 10 (admin), 11 (inti), atau 21 (pembina), sesuai akun.
11 Buka laporan → 12. Eskalasi inti ditangani pembina melalui 13.
10 Buka laporan → 19. Kelola anggota → 20. 21 Buka laporan → 13. Panduan → 22.
15–18 adalah variasi mobile; 14 memuat dasar komponen dan contoh keadaan UI.
25 adalah menu mobile. 15 Buat laporan → 16 → 26 → 27 → 28 → 29 → 17.
15 Lacak laporan → 30 → 17. 23–24 memuat keadaan kosong, memuat, gagal, dan klarifikasi.

Di halaman 05, Kirim memerlukan pernyataan kejujuran. 06 hanya ditampilkan setelah konfirmasi server. Status, percakapan, dan jumlah laporan pada desain adalah ilustrasi. Identitas anggota inti terlapor tidak mendapat akses kasusnya. Kode DEMO bukan rancangan token produksi.

Cakupan: layar inti dan alur formulir mobile lengkap sebagai spesifikasi statis. Formulir edit akun, detail penanganan petugas mobile, variasi tablet, dan seluruh interaksi aplikasi masih perlu implementasi dan pengujian. Aturan lengkap tetap mengacu pada docs/ui-ux.md dan README proyek. Menu “Tentang SAKSI”, “Tugas saya”, dan “Arsip” tidak ditampilkan sebagai navigasi sampai layar tujuannya tersedia; fungsi tersebut tetap bagian rencana produk.

Generator: python scripts/generate-ui-design.py. Tidak memerlukan paket Python tambahan. Generator menimpa artboard hasil generasi di folder ini; lakukan perubahan pada skrip atau salin desain hasil revisi ke file terpisah.
'''
(OUT/'IMPORT-FIGMA.txt').write_text(instructions,encoding='utf-8')
with zipfile.ZipFile(OUT/'laporlab-ui-ux-svg.zip','w',zipfile.ZIP_DEFLATED) as z:
    for p in [*(OUT/b['file'] for b in BOARDS),OUT/'IMPORT-FIGMA.txt',OUT/'manifest.json',OUT/'index.html']:
        z.write(p,p.name)
print(f'Generated {len(BOARDS)} SVG boards in {OUT}')
