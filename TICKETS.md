# SehatFHIR — Tickets Sistem Penunjang Rumah Sakit

Metode: setiap ticket dikerjakan TDD (test merah → implementasi → test hijau),
lalu typecheck + build + `ael check`, push, verifikasi live. Ticket selesai
hanya bila semua PASS.

## Selesai

- [x] T01 Role owner + IT, permission per menu dan server
- [x] T02 Tagihan dari kunjungan selesai, generate QRIS, simulate bayar
- [x] T03 Laporan pendapatan owner
- [x] T04 Skema DB operasional: invoices, invoice_items, payments, medicine_stock, poli_schedules
- [x] T05 Chart aktivitas 7/30 hari dengan shadcn chart

## Berikutnya

- [x] T06 Modul billing TDD (23 test) — invoice persisten PostgreSQL menyusul di ticket yang sama ke PostgreSQL (bukan in-memory), test TDD
- [x] T07 Stok obat persisten + harga, CRUD admin/apoteker, test TDD
- [x] T08 Jadwal poli persisten, CRUD admin, test TDD
- [x] T09 Tagihan itemized dari resep asli (harga obat dari stok), test TDD
- [x] T10 Audit log per user (actor + role asli), halaman IT, test TDD
- [x] T11 Dashboard owner: pendapatan chart 7/30 hari, kunjungan per poli, dokter tersibuk
- [x] T12 Landing representasi 6 role + QRIS untuk show client
- [x] T13 Verifikasi live semua role, screenshot README diperbarui

## Open source

- [x] T14 Invoice persisten PostgreSQL + payments
- [x] T15 docker-compose sekali jalan (db + api + web), .env.example, LICENSE MIT
- [x] T16 Konfigurasi branding/biaya via env, CONTRIBUTING, template issue/PR
- [x] T17 Permission role bisa di-manage admin/IT (matriks, tabel role_permissions, TDD)
- [x] T18 Audit UI tahap 1: empty state jadwal/stok/aktivitas, label Indonesia, Pasien baru hanya admin/dokter/perawat, chart kunjungan dari data
- [x] T19 Audit UI tahap 2: permission admin konsisten, pengaturan role terbaru
- [x] T20 Verifikasi ulang audit UI live sampai pass

## Target 3 hari (2-5 Jan 2027)

- [x] T20 Verifikasi ulang audit UI live sampai pass
- [x] T21 Audit better-layout + better-colors + unslop-dashboard, perbaiki
- [x] T22 Audit security, perbaiki temuan
- [x] T23 Create/edit halaman sendiri, search/filter, empty state
- [x] T24 Verifikasi semua role, screenshot README, repo publik
- [x] T25 Chart kunjungan per jam dari Encounter asli
- [x] T26 Halaman audit log IT/owner
- [ ] T27 Edit pengguna dan lindungi admin, stok/jadwal persisten penuh, screenshot README
