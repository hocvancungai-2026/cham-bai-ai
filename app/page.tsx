"use client";
import { useState, useEffect, useRef } from "react";

// ===== TYPES =====
interface DeBai {
  id: string;
  maDe: string;
  tieuDe: string;
  loaiBai: string;
  diemMax: number;
  de: string;
  barem: string;
  hinhThucNop: string;
  taoLuc: string;
}

interface KetQua {
  diem: number;
  uu_diem: string;
  han_che: string;
  goi_y_sua: string;
  nhan_xet_chung: string;
  chi_tiet_tieu_chi: string;
  van_ban_nhan_dien?: string;
}

interface BaiNop {
  id: number;
  ten: string;
  lop: string;
  maDe: string;
  tieuDe: string;
  loaiBai: string;
  diem: number;
  diemMax: number;
  ketQua: KetQua;
  thoiGian: string;
}

const LOAI_BAI = ["Đoạn NLXH", "Bài NLXH", "Đoạn NLVH", "Bài NLVH"];
const MAT_KHAU_GV = "loan123@";

export default function Home() {
  const [tab, setTab] = useState<"hocsinh" | "giaovien">("hocsinh");
  const [dsBai, setDsBai] = useState<DeBai[]>([]);
  const [dsBaiNop, setDsBaiNop] = useState<BaiNop[]>([]);

  useEffect(() => { taiDuLieu(); }, []);

  async function taiDuLieu() {
    const r = await fetch("/api/de-bai");
    const d = await r.json();
    setDsBai(d.deBai || []);
    setDsBaiNop(d.baiNop || []);
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--mist)" }}>
      {/* NAVBAR */}
      <nav style={{ background: "var(--navy)" }} className="sticky top-0 z-50 px-6 h-14 flex items-center justify-between">
        <div className="font-bold text-white text-lg">
          Học Văn Cùng <span style={{ color: "var(--gold)" }}>Ai</span>
          <span className="ml-3 text-sm font-normal" style={{ color: "#a8b8d8" }}>— Chấm bài AI</span>
        </div>
        <a href="https://tue-mu.vercel.app" className="text-sm" style={{ color: "#a8b8d8" }}>← Về trang chủ</a>
      </nav>

      {/* HERO + TABS */}
      <div style={{ background: "linear-gradient(135deg, var(--navy) 0%, var(--navy-mid) 100%)" }} className="px-6 pt-10 pb-0 text-center">
        <h1 className="text-2xl font-bold text-white mb-2">✦ Chấm bài AI</h1>
        <p className="text-sm mb-7" style={{ color: "#a8b8d8" }}>Nộp bài — nhận điểm & nhận xét ngay lập tức</p>
        <div className="flex justify-center gap-1">
          {(["hocsinh", "giaovien"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-8 py-3 rounded-t-lg text-sm font-semibold transition-all ${tab === t ? "bg-white text-blue-900" : "text-blue-200 hover:text-white"}`}
              style={tab === t ? {} : { background: "rgba(255,255,255,0.08)" }}>
              {t === "hocsinh" ? "📝 Nộp bài" : "🔒 Giáo viên"}
            </button>
          ))}
        </div>
      </div>

      {/* NỘI DUNG */}
      <div className="max-w-2xl mx-auto px-4 py-8">
        {tab === "hocsinh"
          ? <TabHocSinh dsBai={dsBai} onNopXong={taiDuLieu} />
          : <TabGiaoVien dsBai={dsBai} dsBaiNop={dsBaiNop} onCapNhat={taiDuLieu} />}
      </div>
    </div>
  );
}

// ===================================================
// TAB HỌC SINH
// ===================================================
function TabHocSinh({ dsBai, onNopXong }: { dsBai: DeBai[]; onNopXong: () => void }) {
  const [ten, setTen] = useState("");
  const [lop, setLop] = useState("");
  const [maDe, setMaDe] = useState("");
  const [baiText, setBaiText] = useState("");
  const [anhBase64, setAnhBase64] = useState<string | null>(null);
  const [anhPreview, setAnhPreview] = useState<string | null>(null);
  const [dang, setDang] = useState(false);
  const [ketQua, setKetQua] = useState<KetQua | null>(null);
  const [deDuoc, setDeDuoc] = useState<DeBai | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const deChon = dsBai.find(d => d.maDe === maDe) || null;

  function chonAnh(file: File) {
    const reader = new FileReader();
    reader.onload = e => {
      const result = e.target?.result as string;
      setAnhBase64(result);
      setAnhPreview(result);
    };
    reader.readAsDataURL(file);
  }

  async function nopBai() {
    if (!ten.trim()) { alert("Vui lòng nhập họ tên."); return; }
    if (!lop.trim()) { alert("Vui lòng nhập lớp."); return; }
    if (!deChon) { alert("Vui lòng chọn mã đề."); return; }
    const canText = deChon.hinhThucNop !== "image";
    const canImage = deChon.hinhThucNop !== "text";
    if (canText && !baiText.trim() && !anhBase64) { alert("Vui lòng nhập bài làm hoặc tải ảnh lên."); return; }
    if (!canText && !anhBase64) { alert("Đề này yêu cầu chụp ảnh bài viết tay."); return; }

    setDang(true);
    setKetQua(null);

    const hinhThuc = anhBase64 ? "image" : "text";
    const baiGui = anhBase64 ? anhBase64 : baiText;

    const r = await fetch("/api/cham-bai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        baiLam: baiGui, hinhThuc,
        de: deChon.de, barem: deChon.barem,
        loaiBai: deChon.loaiBai, diemMax: deChon.diemMax,
      }),
    });

    const data = await r.json();
    setDang(false);

    if (data.ok) {
      setKetQua(data.ketQua);
      setDeDuoc(deChon);
      // Lưu bài nộp
      await fetch("/api/de-bai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "luu-bai",
          bai: { ten, lop, maDe, tieuDe: deChon.tieuDe, loaiBai: deChon.loaiBai, diem: data.ketQua.diem, diemMax: deChon.diemMax, ketQua: data.ketQua },
        }),
      });
      onNopXong();
    } else {
      alert("Có lỗi khi chấm bài. Vui lòng thử lại.");
    }
  }

  if (ketQua && deDuoc) return (
    <KetQuaView ten={ten} lop={lop} ketQua={ketQua} de={deDuoc}
      onLamLai={() => { setKetQua(null); setBaiText(""); setAnhBase64(null); setAnhPreview(null); setMaDe(""); }} />
  );

  return (
    <div className="space-y-4">
      {/* Thông tin */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="font-bold mb-4" style={{ color: "var(--navy)" }}>📋 Thông tin học sinh</h2>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#556080" }}>Họ và tên</label>
            <input value={ten} onChange={e => setTen(e.target.value)} placeholder="Nguyễn Văn A"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" style={{ borderColor: "var(--line)" }} />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#556080" }}>Lớp</label>
            <input value={lop} onChange={e => setLop(e.target.value)} placeholder="11A3"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" style={{ borderColor: "var(--line)" }} />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#556080" }}>Mã đề bài</label>
          <select value={maDe} onChange={e => setMaDe(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" style={{ borderColor: "var(--line)" }}>
            <option value="">— Chọn mã đề —</option>
            {dsBai.map(d => <option key={d.id} value={d.maDe}>{d.maDe} — {d.tieuDe}</option>)}
          </select>
        </div>
        {deChon && (
          <div className="mt-3 p-3 rounded-lg text-sm" style={{ background: "var(--gold-soft)", color: "#6b5a2a" }}>
            <strong>{deChon.loaiBai}</strong> · Thang điểm: <strong>{deChon.diemMax}</strong> điểm
            · Hình thức: <strong>{deChon.hinhThucNop === "both" ? "Text hoặc ảnh" : deChon.hinhThucNop === "image" ? "Chụp ảnh" : "Gõ text"}</strong>
          </div>
        )}
      </div>

      {/* Bài làm */}
      {deChon && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="font-bold mb-1" style={{ color: "var(--navy)" }}>✏️ Bài làm</h2>
          <p className="text-sm mb-4" style={{ color: "#8896b0" }}>{deChon.de}</p>

          {/* Text */}
          {deChon.hinhThucNop !== "image" && (
            <div className="mb-4">
              <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#556080" }}>Gõ bài làm</label>
              <textarea value={baiText} onChange={e => setBaiText(e.target.value)} rows={8}
                placeholder="Gõ hoặc dán bài làm vào đây..."
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400 resize-y"
                style={{ borderColor: "var(--line)" }} />
            </div>
          )}

          {/* Ảnh */}
          {deChon.hinhThucNop !== "text" && (
            <div>
              {deChon.hinhThucNop === "both" && <p className="text-xs text-center mb-2" style={{ color: "#8896b0" }}>— hoặc chụp ảnh bài viết tay —</p>}
              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={e => e.preventDefault()}
                onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) chonAnh(f); }}
                className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all hover:border-blue-400"
                style={{ borderColor: anhPreview ? "var(--navy-soft)" : "var(--line)" }}>
                {anhPreview
                  ? <img src={anhPreview} alt="preview" className="max-h-64 mx-auto rounded-lg" />
                  : <div style={{ color: "#8896b0" }}>
                      <div className="text-3xl mb-2">📷</div>
                      <p className="text-sm font-medium">Bấm để chọn ảnh hoặc kéo thả vào đây</p>
                      <p className="text-xs mt-1">Hỗ trợ JPG, PNG, WEBP</p>
                    </div>}
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) chonAnh(f); }} />
              {anhPreview && (
                <button onClick={() => { setAnhBase64(null); setAnhPreview(null); }}
                  className="mt-2 text-xs w-full text-center" style={{ color: "#b94040" }}>✕ Xóa ảnh</button>
              )}
            </div>
          )}
        </div>
      )}

      <button onClick={nopBai} disabled={dang || !deChon}
        className="w-full py-4 rounded-xl font-bold text-white text-base transition-all disabled:opacity-50"
        style={{ background: dang ? "#8896b0" : "var(--navy)" }}>
        {dang ? "⏳ AI đang chấm bài..." : "Nộp bài & Chấm điểm →"}
      </button>
    </div>
  );
}

// ===================================================
// KẾT QUẢ
// ===================================================
function KetQuaView({ ten, lop, ketQua, de, onLamLai }: { ten: string; lop: string; ketQua: KetQua; de: DeBai; onLamLai: () => void }) {
  return (
    <div className="space-y-4">
      {/* Điểm */}
      <div className="rounded-xl p-8 text-center text-white" style={{ background: "linear-gradient(135deg, var(--navy) 0%, var(--navy-mid) 100%)" }}>
        <p className="text-sm mb-1" style={{ color: "#a8b8d8" }}>KẾT QUẢ CHẤM BÀI</p>
        <div className="text-6xl font-black" style={{ color: "var(--gold)" }}>
          {ketQua.diem.toFixed(2)}<span className="text-2xl" style={{ color: "#c5d3e8" }}>/{de.diemMax}</span>
        </div>
        <p className="mt-2" style={{ color: "#c5d3e8" }}>{ten} — Lớp {lop}</p>
        <p className="text-sm mt-1" style={{ color: "#a8b8d8" }}>{de.tieuDe}</p>
      </div>

      {/* Văn bản nhận diện từ ảnh */}
      {ketQua.van_ban_nhan_dien && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="font-bold text-sm uppercase tracking-wide mb-2" style={{ color: "#556080" }}>📖 Văn bản nhận diện từ ảnh</h3>
          <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "#2a2f3d" }}>{ketQua.van_ban_nhan_dien}</p>
        </div>
      )}

      {/* Ưu điểm */}
      <div className="bg-white rounded-xl shadow-sm p-5 border-l-4" style={{ borderColor: "#2d7a4f" }}>
        <h3 className="font-bold text-sm uppercase tracking-wide mb-2" style={{ color: "#2d7a4f" }}>✦ Ưu điểm</h3>
        <p className="text-sm leading-relaxed" style={{ color: "#2a2f3d" }}>{ketQua.uu_diem}</p>
      </div>

      {/* Hạn chế */}
      <div className="bg-white rounded-xl shadow-sm p-5 border-l-4" style={{ borderColor: "#b94040" }}>
        <h3 className="font-bold text-sm uppercase tracking-wide mb-2" style={{ color: "#b94040" }}>✦ Cần cải thiện</h3>
        <p className="text-sm leading-relaxed" style={{ color: "#2a2f3d" }}>{ketQua.han_che}</p>
      </div>

      {/* Gợi ý sửa */}
      <div className="bg-white rounded-xl shadow-sm p-5 border-l-4" style={{ borderColor: "var(--gold)" }}>
        <h3 className="font-bold text-sm uppercase tracking-wide mb-2" style={{ color: "#6b5a2a" }}>💡 Gợi ý cách viết hay hơn</h3>
        <p className="text-sm leading-relaxed italic" style={{ color: "#2a2f3d" }}>{ketQua.goi_y_sua}</p>
      </div>

      {/* Chi tiết tiêu chí */}
      <div className="bg-white rounded-xl shadow-sm p-5">
        <h3 className="font-bold text-sm uppercase tracking-wide mb-2" style={{ color: "#556080" }}>📋 Chi tiết theo barem</h3>
        <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "#2a2f3d" }}>{ketQua.chi_tiet_tieu_chi}</p>
      </div>

      {/* Nhận xét chung */}
      <div className="rounded-xl p-5" style={{ background: "var(--gold-soft)", borderLeft: "3px solid var(--gold)" }}>
        <h3 className="font-bold text-sm uppercase tracking-wide mb-2" style={{ color: "#6b5a2a" }}>✦ Nhận xét chung</h3>
        <p className="text-sm leading-relaxed" style={{ color: "#6b5a2a" }}>{ketQua.nhan_xet_chung}</p>
      </div>

      <button onClick={onLamLai} className="w-full py-3 rounded-xl font-bold border-2 text-sm transition-all hover:text-white"
        style={{ borderColor: "var(--navy)", color: "var(--navy)" }}
        onMouseOver={e => { (e.target as HTMLButtonElement).style.background = "var(--navy)"; }}
        onMouseOut={e => { (e.target as HTMLButtonElement).style.background = "transparent"; }}>
        ← Làm bài khác
      </button>
    </div>
  );
}

// ===================================================
// TAB GIÁO VIÊN
// ===================================================
function TabGiaoVien({ dsBai, dsBaiNop, onCapNhat }: { dsBai: DeBai[]; dsBaiNop: BaiNop[]; onCapNhat: () => void }) {
  const [daDangNhap, setDaDangNhap] = useState(false);
  const [mk, setMk] = useState("");
  const [loi, setLoi] = useState(false);
  const [sub, setSub] = useState<"de" | "bai">("bai");
  const [showForm, setShowForm] = useState(false);
  const [filterLop, setFilterLop] = useState("");
  const [filterLoai, setFilterLoai] = useState("");
  const [chiTiet, setChiTiet] = useState<BaiNop | null>(null);

  // Form đề mới
  const [maDe, setMaDe] = useState("");
  const [tieuDe, setTieuDe] = useState("");
  const [loaiBai, setLoaiBai] = useState(LOAI_BAI[0]);
  const [diemMax, setDiemMax] = useState(2);
  const [de, setDe] = useState("");
  const [barem, setBarem] = useState("");
  const [hinhThucNop, setHinhThucNop] = useState("both");
  const [dangLuu, setDangLuu] = useState(false);

  function dangNhap() {
    if (mk === MAT_KHAU_GV) { setDaDangNhap(true); setLoi(false); }
    else setLoi(true);
  }

  async function themDe() {
    if (!maDe || !tieuDe || !de || !barem) { alert("Vui lòng điền đầy đủ thông tin đề."); return; }
    setDangLuu(true);
    await fetch("/api/de-bai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "them-de", de: { maDe, tieuDe, loaiBai, diemMax, de, barem, hinhThucNop } }),
    });
    setDangLuu(false);
    setShowForm(false);
    setMaDe(""); setTieuDe(""); setDe(""); setBarem("");
    onCapNhat();
  }

  async function xoaDe(id: string) {
    if (!confirm("Xóa đề này?")) return;
    await fetch("/api/de-bai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "xoa-de", id }),
    });
    onCapNhat();
  }

  const baiLoc = dsBaiNop.filter(b =>
    (!filterLop || b.lop.toLowerCase().includes(filterLop.toLowerCase())) &&
    (!filterLoai || b.loaiBai === filterLoai)
  );

  function xuatCSV() {
    const rows = [["Thời gian","Họ tên","Lớp","Mã đề","Loại bài","Điểm","Điểm tối đa","Nhận xét"]];
    baiLoc.forEach(b => rows.push([b.thoiGian, b.ten, b.lop, b.maDe, b.loaiBai, String(b.diem), String(b.diemMax), b.ketQua.nhan_xet_chung?.replace(/\n/g," ") || ""]));
    const csv = rows.map(r => r.map(c => `"${c.replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "cham-bai.csv"; a.click();
  }

  if (!daDangNhap) return (
    <div className="bg-white rounded-xl shadow-sm p-8 max-w-sm mx-auto">
      <h2 className="font-bold text-lg mb-6 text-center" style={{ color: "var(--navy)" }}>🔒 Đăng nhập Giáo viên</h2>
      <input type="password" value={mk} onChange={e => setMk(e.target.value)} onKeyDown={e => e.key === "Enter" && dangNhap()}
        placeholder="Nhập mật khẩu" className="w-full border rounded-lg px-4 py-3 text-sm mb-3 focus:outline-none focus:border-blue-400" style={{ borderColor: "var(--line)" }} />
      <button onClick={dangNhap} className="w-full py-3 rounded-lg font-bold text-white text-sm" style={{ background: "var(--navy)" }}>Đăng nhập</button>
      {loi && <p className="text-red-500 text-sm text-center mt-2">Mật khẩu không đúng</p>}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
      <div className="flex gap-2">
        {(["bai","de"] as const).map(s => (
          <button key={s} onClick={() => setSub(s)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${sub === s ? "text-white" : "bg-white"}`}
            style={sub === s ? { background: "var(--navy)" } : { color: "var(--navy)", border: "1.5px solid var(--line)" }}>
            {s === "bai" ? "📊 Bài đã nộp" : "📚 Kho đề"}
          </button>
        ))}
      </div>

      {/* KHO ĐỀ */}
      {sub === "de" && (
        <div className="space-y-3">
          <button onClick={() => setShowForm(!showForm)}
            className="w-full py-3 rounded-xl font-bold text-white text-sm"
            style={{ background: "var(--navy-soft)" }}>
            {showForm ? "✕ Đóng form" : "+ Thêm đề mới"}
          </button>

          {showForm && (
            <div className="bg-white rounded-xl shadow-sm p-6 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#556080" }}>Mã đề</label>
                  <input value={maDe} onChange={e => setMaDe(e.target.value)} placeholder="VD: NV001"
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none" style={{ borderColor: "var(--line)" }} />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#556080" }}>Loại bài</label>
                  <select value={loaiBai} onChange={e => setLoaiBai(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none" style={{ borderColor: "var(--line)" }}>
                    {LOAI_BAI.map(l => <option key={l}>{l}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#556080" }}>Tiêu đề đề bài</label>
                <input value={tieuDe} onChange={e => setTieuDe(e.target.value)} placeholder="VD: Bàn về lòng dũng cảm"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none" style={{ borderColor: "var(--line)" }} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#556080" }}>Thang điểm</label>
                  <select value={diemMax} onChange={e => setDiemMax(Number(e.target.value))}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none" style={{ borderColor: "var(--line)" }}>
                    <option value={2}>2.0 điểm</option>
                    <option value={4}>4.0 điểm</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#556080" }}>Hình thức nộp</label>
                  <select value={hinhThucNop} onChange={e => setHinhThucNop(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none" style={{ borderColor: "var(--line)" }}>
                    <option value="both">Text hoặc ảnh</option>
                    <option value="text">Chỉ gõ text</option>
                    <option value="image">Chỉ chụp ảnh</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#556080" }}>Đề bài (hiển thị cho học sinh)</label>
                <textarea value={de} onChange={e => setDe(e.target.value)} rows={4}
                  placeholder="Gõ đề bài đầy đủ vào đây..."
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none resize-y" style={{ borderColor: "var(--line)" }} />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wide mb-1 block" style={{ color: "#556080" }}>Barem / Hướng dẫn chấm điểm</label>
                <textarea value={barem} onChange={e => setBarem(e.target.value)} rows={6}
                  placeholder="Dán barem chấm điểm vào đây (AI sẽ dùng để chấm)..."
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none resize-y" style={{ borderColor: "var(--line)" }} />
              </div>
              <button onClick={themDe} disabled={dangLuu}
                className="w-full py-3 rounded-lg font-bold text-white text-sm disabled:opacity-50"
                style={{ background: "var(--navy)" }}>
                {dangLuu ? "Đang lưu..." : "Lưu đề bài"}
              </button>
            </div>
          )}

          {dsBai.length === 0
            ? <div className="text-center py-12" style={{ color: "#8896b0" }}>Chưa có đề bài nào. Bấm "Thêm đề mới" để bắt đầu.</div>
            : dsBai.map(d => (
              <div key={d.id} className="bg-white rounded-xl shadow-sm p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold px-2 py-1 rounded mr-2" style={{ background: "var(--gold-soft)", color: "#6b5a2a" }}>{d.maDe}</span>
                    <span className="font-bold text-sm" style={{ color: "var(--navy)" }}>{d.tieuDe}</span>
                  </div>
                  <button onClick={() => xoaDe(d.id)} className="text-xs ml-2 shrink-0" style={{ color: "#b94040" }}>✕ Xóa</button>
                </div>
                <p className="text-xs mt-2" style={{ color: "#8896b0" }}>{d.loaiBai} · {d.diemMax}đ · {d.hinhThucNop === "both" ? "Text/Ảnh" : d.hinhThucNop === "image" ? "Chỉ ảnh" : "Chỉ text"} · {d.taoLuc}</p>
              </div>
            ))}
        </div>
      )}

      {/* BÀI ĐÃ NỘP */}
      {sub === "bai" && (
        <div className="space-y-3">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { num: dsBaiNop.length, label: "Bài đã nộp" },
              { num: dsBaiNop.filter(b => b.thoiGian.includes(new Date().toLocaleDateString("vi-VN").split("/").join("/"))).length, label: "Hôm nay" },
              { num: dsBaiNop.length ? (dsBaiNop.reduce((s,b) => s+b.diem,0)/dsBaiNop.length).toFixed(2) : "—", label: "Điểm TB" },
            ].map((s,i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm p-4 text-center">
                <div className="text-2xl font-black" style={{ color: "var(--navy)" }}>{s.num}</div>
                <div className="text-xs mt-1" style={{ color: "#8896b0" }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Lọc + Xuất */}
          <div className="flex gap-2 flex-wrap">
            <input value={filterLop} onChange={e => setFilterLop(e.target.value)} placeholder="Lọc theo lớp..."
              className="border rounded-lg px-3 py-2 text-sm flex-1 focus:outline-none" style={{ borderColor: "var(--line)" }} />
            <select value={filterLoai} onChange={e => setFilterLoai(e.target.value)}
              className="border rounded-lg px-3 py-2 text-sm focus:outline-none" style={{ borderColor: "var(--line)" }}>
              <option value="">Tất cả loại</option>
              {LOAI_BAI.map(l => <option key={l}>{l}</option>)}
            </select>
            <button onClick={xuatCSV} className="px-4 py-2 rounded-lg text-xs font-bold text-white" style={{ background: "#2d7a4f" }}>⬇ CSV</button>
          </div>

          {baiLoc.length === 0
            ? <div className="text-center py-12" style={{ color: "#8896b0" }}>Chưa có bài nộp nào.</div>
            : baiLoc.map(b => (
              <div key={b.id} onClick={() => setChiTiet(b)}
                className="bg-white rounded-xl shadow-sm p-4 cursor-pointer hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm" style={{ color: "var(--navy)" }}>{b.ten}</span>
                  <span className="font-black text-lg" style={{ color: "var(--gold)" }}>{b.diem.toFixed(2)}<span className="text-xs font-normal" style={{ color: "#8896b0" }}>/{b.diemMax}</span></span>
                </div>
                <p className="text-xs" style={{ color: "#8896b0" }}>
                  <span className="font-semibold px-1 py-0.5 rounded mr-1" style={{ background: "var(--gold-soft)", color: "#6b5a2a" }}>{b.maDe}</span>
                  Lớp {b.lop} · {b.loaiBai} · {b.thoiGian}
                </p>
              </div>
            ))}
        </div>
      )}

      {/* MODAL CHI TIẾT */}
      {chiTiet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(10,20,50,0.5)" }}
          onClick={e => { if (e.target === e.currentTarget) setChiTiet(null); }}>
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-screen overflow-y-auto p-6 relative">
            <button onClick={() => setChiTiet(null)} className="absolute top-4 right-4 text-xl" style={{ color: "#8896b0" }}>×</button>
            <p className="text-xs mb-1" style={{ color: "#8896b0" }}>{chiTiet.thoiGian}</p>
            <h3 className="font-bold text-lg mb-1" style={{ color: "var(--navy)" }}>{chiTiet.ten} — Lớp {chiTiet.lop}</h3>
            <p className="text-sm mb-4" style={{ color: "#8896b0" }}>{chiTiet.loaiBai} · Mã đề: {chiTiet.maDe}</p>
            <div className="text-center py-4 rounded-xl mb-4" style={{ background: "var(--navy)" }}>
              <div className="text-4xl font-black" style={{ color: "var(--gold)" }}>{chiTiet.diem.toFixed(2)}<span className="text-lg" style={{ color: "#c5d3e8" }}>/{chiTiet.diemMax}</span></div>
            </div>
            {chiTiet.ketQua.van_ban_nhan_dien && <div className="mb-3 p-3 rounded-lg" style={{ background: "var(--mist)" }}><p className="text-xs font-bold mb-1" style={{ color: "#556080" }}>VĂN BẢN NHẬN DIỆN</p><p className="text-sm whitespace-pre-wrap">{chiTiet.ketQua.van_ban_nhan_dien}</p></div>}
            <div className="space-y-3 text-sm">
              <div className="p-3 rounded-lg border-l-4" style={{ borderColor: "#2d7a4f", background: "#e6f4ec" }}><strong style={{ color: "#2d7a4f" }}>Ưu điểm:</strong> <span style={{ color: "#1d4d35" }}>{chiTiet.ketQua.uu_diem}</span></div>
              <div className="p-3 rounded-lg border-l-4" style={{ borderColor: "#b94040", background: "#faeaea" }}><strong style={{ color: "#b94040" }}>Hạn chế:</strong> <span style={{ color: "#7a2020" }}>{chiTiet.ketQua.han_che}</span></div>
              <div className="p-3 rounded-lg border-l-4" style={{ borderColor: "var(--gold)", background: "var(--gold-soft)" }}><strong style={{ color: "#6b5a2a" }}>Gợi ý sửa:</strong> <span style={{ color: "#6b5a2a" }}>{chiTiet.ketQua.goi_y_sua}</span></div>
              <div className="p-3 rounded-lg" style={{ background: "var(--mist)" }}><strong style={{ color: "#556080" }}>Chi tiết barem:</strong><br /><span className="whitespace-pre-wrap">{chiTiet.ketQua.chi_tiet_tieu_chi}</span></div>
              <div className="p-3 rounded-lg border-l-4" style={{ borderColor: "var(--navy-soft)", background: "#eef2fb" }}><strong style={{ color: "var(--navy)" }}>Nhận xét chung:</strong> <span>{chiTiet.ketQua.nhan_xet_chung}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
