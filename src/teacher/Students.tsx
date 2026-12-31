import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { guru } from '../lib/api.ts'
import type { ClassData } from '../lib/types.ts'
import { useLoad } from '../lib/util.ts'
import { Btn, Confirm, Dialog, Field, Loading, Notice, toast } from '../ui/kit.tsx'
import { LaneNo } from '../ui/Track.tsx'

export function ClassTabs({ list, value, onPick }: { list: { id: string; name: string }[]; value: string; onPick: (id: string) => void }) {
  return <div className="no-print flex flex-wrap gap-1.5" role="group" aria-label="Pilih kelas">{list.map((c) => <button key={c.id} type="button" aria-pressed={c.id === value} onClick={() => onPick(c.id)} className={`min-h-11 rounded-md px-5 font-semibold ${c.id === value ? 'bg-electric text-night' : 'bg-deck hover:bg-rail'}`}>{c.name}</button>)}</div>
}
export function useClasses() {
  const [q, setQ] = useSearchParams()
  const { data, reload } = useLoad<{ classes: { id: string; name: string }[] }>(() => guru('overview'), [])
  const list = data?.classes ?? []
  const id = list.find((c) => c.id === q.get('kelas'))?.id ?? list[0]?.id ?? ''
  return { list, id, pick: (k: string) => setQ({ kelas: k }, { replace: true }), reload }
}
export function Students() {
  const { list, id, pick, reload } = useClasses()
  if (!id) return <Loading />
  return <div className="max-w-6xl space-y-6"><h1 className="text-4xl">Murid</h1><ClassTabs list={list} value={id} onPick={pick} /><ClassView key={id} id={id} onRename={reload} /></div>
}
function ClassView({ id, onRename }: { id: string; onRename: () => void }) {
  const { data: d, error, reload } = useLoad<ClassData>(() => guru('class', { p_class: id }), [id])
  const [box, setBox] = useState<null | 'add' | 'mix' | 'rename' | { regen: string; name: string } | { edit: ClassData['students'][number] } | { group: ClassData['groups'][number] }>(null)
  const [text, setText] = useState('')
  const [grp, setGrp] = useState('')
  if (!d) return error ? <Notice tone="error">{error}</Notice> : <Loading />
  const act = async (fn: string, args: object, msg: string) => { try { await guru(fn, args); toast(msg); setBox(null); await reload(); if (fn === 'rename_class') onRename() } catch (e) { toast((e as Error).message, true) } }
  const names = text.split('\n').map((x) => x.trim()).filter(Boolean)
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Btn kind="go" onClick={() => { setText(''); setBox('add') }}>Tambah murid</Btn><Btn onClick={() => setBox('mix')} disabled={!d.students.length}>Agih rawak</Btn>
        <Link to={`/guru/cetak/kod/${id}`} className="inline-flex min-h-11 items-center rounded-md bg-deck px-4 font-semibold hover:bg-rail">Cetak kad kod</Link><Btn onClick={() => { setText(d.name); setBox('rename') }}>Tukar nama kelas</Btn>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {d.groups.map((g) => {
          const m = d.students.filter((s) => s.group_id === g.id)
          return (
            <section key={g.id} className="panel p-5">
              <div className="flex items-start gap-3">
                <LaneNo no={g.no} />
                <div className="flex-1"><h2 className="text-xl">{g.name}</h2><p className="text-mute">{m.length} ahli, mula di CP{g.start_checkpoint}</p></div>
                <div className="text-right"><p className="text-sm text-mute">Kod kumpulan</p><p className="num text-2xl font-extrabold tracking-wider">{g.code}</p></div>
              </div>
              <ul className="my-4 grid gap-x-5 sm:grid-cols-2">{m.map((s) => <li key={s.id}><button type="button" className="min-h-10 w-full truncate border-b border-rail/50 text-left hover:text-electric" onClick={() => { setText(s.name); setGrp(g.id); setBox({ edit: s }) }}>{s.name}</button></li>)}{!m.length && <li className="text-mute">Belum ada ahli.</li>}</ul>
              <div className="flex gap-2"><Btn kind="line" onClick={() => { setText(g.name); setBox({ group: g }) }}>Tukar nama</Btn><Btn kind="line" onClick={() => setBox({ regen: g.id, name: g.name })}>Jana kod baru</Btn></div>
            </section>
          )
        })}
      </div>
      {box === 'add' && <Dialog title={`Tambah murid ke ${d.name}`} onClose={() => setBox(null)}>
        <Field label="Senarai nama" hint="Satu nama setiap baris. Anda boleh menampal terus dari Excel."><textarea autoFocus className="field" rows={9} value={text} onChange={(e) => setText(e.target.value)} /></Field>
        <div className="mt-4 flex justify-end gap-2"><Btn onClick={() => setBox(null)}>Batal</Btn><Btn kind="go" disabled={!names.length} onClick={() => act('add_students', { p_class: id, p_names: names }, `${names.length} murid ditambah.`)}>Tambah {names.length || ''} murid</Btn></div></Dialog>}
      {box === 'mix' && <Confirm title="Agih semula semua murid?" yes="Agih rawak" onClose={() => setBox(null)} onYes={() => act('shuffle_groups', { p_class: id }, 'Murid telah diagih kepada 4 kumpulan.')}>Kumpulan sekarang akan digantikan dengan agihan rawak yang seimbang.</Confirm>}
      {(box === 'rename' || (box && typeof box === 'object' && 'group' in box)) && <Dialog title={box === 'rename' ? 'Tukar nama kelas' : 'Tukar nama kumpulan'} onClose={() => setBox(null)}>
        <Field label="Nama"><input autoFocus className="field" maxLength={40} value={text} onChange={(e) => setText(e.target.value)} /></Field>
        <div className="mt-4 flex justify-end gap-2"><Btn onClick={() => setBox(null)}>Batal</Btn><Btn kind="go" disabled={!text.trim()} onClick={() => (box === 'rename' ? act('rename_class', { p_class: id, p_name: text }, 'Nama kelas telah ditukar.') : act('update_group', { p_id: (box as { group: { id: string } }).group.id, p_name: text }, 'Nama kumpulan telah ditukar.'))}>Simpan</Btn></div></Dialog>}
      {box && typeof box === 'object' && 'regen' in box && <Confirm title={`Jana kod baru untuk ${box.name}?`} yes="Jana kod baru" onClose={() => setBox(null)} onYes={() => act('regen_code', { p_group: box.regen }, 'Kod baru telah dijana.')}>Kod lama tidak lagi sah, dan telefon kumpulan ini akan dilog keluar. Kemajuan tidak hilang.</Confirm>}
      {box && typeof box === 'object' && 'edit' in box && <Dialog title="Edit murid" onClose={() => setBox(null)}>
        <div className="space-y-4"><Field label="Nama"><input className="field" maxLength={80} value={text} onChange={(e) => setText(e.target.value)} /></Field>
          <Field label="Kumpulan"><select className="field" value={grp} onChange={(e) => setGrp(e.target.value)}>{d.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field></div>
        <div className="mt-5 flex flex-wrap justify-end gap-2"><Btn kind="danger" className="mr-auto" onClick={() => act('delete_student', { p_id: box.edit.id }, 'Murid telah dipadam.')}>Padam murid</Btn><Btn onClick={() => setBox(null)}>Batal</Btn><Btn kind="go" disabled={!text.trim()} onClick={() => act('update_student', { p_id: box.edit.id, p_name: text, p_group: grp }, 'Murid telah dikemas kini.')}>Simpan</Btn></div></Dialog>}
    </>
  )
}
export function PrintCodes() {
  const { id } = useParams()
  const { data: d } = useLoad<ClassData>(() => guru('class', { p_class: id }), [id])
  if (!d) return <Loading />
  return (
    <div>
      <div className="no-print mb-6 flex flex-wrap items-center gap-3"><h1 className="flex-1 text-3xl">Kad kod {d.name}</h1><Link to={`/guru/murid?kelas=${id}`} className="inline-flex min-h-11 items-center rounded-md bg-deck px-4 font-semibold">Kembali</Link><Btn kind="go" onClick={() => print()}>Cetak kad</Btn></div>
      <div className="grid gap-4 sm:grid-cols-2">
        {d.groups.map((g) => (
          <div key={g.id} className="break-inside-avoid rounded-md border-2 border-dashed border-black/40 bg-white p-5 text-black">
            <div className="flex items-start justify-between gap-3"><div><p className="text-lg">{d.name}</p><p className="display text-3xl font-bold">{g.name}</p></div><QRCodeSVG value={location.origin} size={84} /></div>
            <p className="num my-3 text-5xl font-extrabold tracking-widest">{g.code}</p>
            <p>Buka <b>{location.host}</b> dan masukkan kod ini. Mula di <b>CP{g.start_checkpoint}</b>.</p>
            <p className="mt-2 text-sm">{d.students.filter((s) => s.group_id === g.id).map((s) => s.name).join(', ')}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
