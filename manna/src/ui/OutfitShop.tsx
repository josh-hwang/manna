/** 아바타 꾸미기: 3D 미리보기(드래그 회전) + 옷 · 헤어 · 손 소품 · 가방 · 머리 장식 · 오늘의 기분 탭 + 구매/장착 */
import { Canvas } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import { useProfile } from '../state/profile'
import { useWardrobe } from '../state/wardrobe'
import { Avatar, defaultLook } from '../world/avatar/Avatar'
import { MoodIcon } from '../world/avatar/MoodIcon'
import {
  BAG_ITEMS, EXTRA_OUTFITS, HAIR_COLORS, HAIR_STYLES, HAND_ITEMS, HEAD_ITEMS, MOODS,
  type AccessoryItem, type EquippedCustom, type MoodId, type WardrobeCategory,
} from '../world/avatar/wardrobe'
import { setupRenderer } from '../world/renderer'
import { toast } from './Toast'
import { useModalClose } from './useModalClose'

// 탭에는 심볼만 보이고, label은 화면 낭독기와 마우스 올림 설명에 쓴다
const TABS: { id: WardrobeCategory; label: string; icon: string }[] = [
  { id: 'outfit', label: '옷', icon: '👕' },
  { id: 'hair', label: '헤어', icon: '💇' },
  { id: 'hand', label: '손 소품', icon: '💐' },
  { id: 'bag', label: '가방', icon: '🎒' },
  { id: 'head', label: '머리 장식', icon: '🎀' },
  { id: 'mood', label: '오늘의 기분', icon: '😊' },
]

const ACC_ICON: Record<string, string> = {
  none: '➖',
  bible: '📖',
  bulletin: '📄',
  qtbook: '📗',
  snack: '🍪',
  phone: '📱',
  guitar: '🎸',
  bouquet: '💐',
  tambourine: '🥁',
  lantern: '🏮',
  ecobag: '👜',
  pouch: '👝',
  backpack: '🎒',
  crossbag: '💼',
  angel_wings: '🪽',
  glasses: '👓',
  sprout: '🌱',
  beret: '🎨',
  beanie: '🧶',
  flower_crown: '🌸',
  halo: '😇',
}

function Preview({ outfitId, custom }: { outfitId: string; custom: EquippedCustom }) {
  const id = useProfile((s) => s.profile!.id)
  const nickname = useProfile((s) => s.profile!.nickname ?? '')
  const look = useMemo(() => defaultLook(id), [id])
  const [yaw, setYaw] = useState(0.4)
  const dragX = useRef<number | null>(null)

  return (
    <div
      className="preview"
      data-testid="outfit-preview"
      onPointerDown={(e) => {
        dragX.current = e.clientX
      }}
      onPointerMove={(e) => {
        if (dragX.current === null) return
        setYaw((y) => y + (e.clientX - dragX.current!) * 0.015)
        dragX.current = e.clientX
      }}
      onPointerUp={() => {
        dragX.current = null
      }}
      onPointerLeave={() => {
        dragX.current = null
      }}
    >
      <Canvas
        legacy
        dpr={1}
        camera={{ fov: 35, position: [0, 1.35, 4.7] }} // 머리 위 이름표까지 담기게
        onCreated={(st) => {
          setupRenderer(st)
          st.camera.lookAt(0, 1.19, 0)
        }}
      >
        <ambientLight intensity={0.95} />
        <directionalLight position={[2, 4, 3]} intensity={0.85} />
        <Avatar nickname={nickname} outfitId={outfitId} look={look} position={[0, 0]} facing={yaw} walking={false} custom={custom} />
      </Canvas>
      <button
        type="button"
        className="preview-turn"
        onClick={(e) => {
          e.stopPropagation()
          setYaw((y) => y + Math.PI / 2)
        }}
      >
        ↻ 돌리기
      </button>
    </div>
  )
}

export default function OutfitShop({ onClose }: { onClose: () => void }) {
  const profile = useProfile((s) => s.profile)!
  const ownedDb = useProfile((s) => s.owned)
  const dbOutfits = useProfile((s) => s.outfits)
  const wOwned = useWardrobe((s) => s.owned)
  const equippedCustom = useWardrobe((s) => s.equipped)

  const [tab, setTab] = useState<WardrobeCategory>('outfit')
  const [selDbOutfit, setSelDbOutfit] = useState(profile.equipped_outfit)
  const [previewPatch, setPreviewPatch] = useState<Partial<EquippedCustom>>({})
  const [busy, setBusy] = useState(false)
  useModalClose(onClose)

  const previewCustom: EquippedCustom = { ...equippedCustom, ...previewPatch }

  async function actDb(rpc: 'buy_outfit' | 'equip_outfit', id: string) {
    if (busy) return
    setBusy(true)
    try {
      await useProfile.getState().applyRpc(rpc, { p_outfit_id: id })
      useWardrobe.getState().clearClothesOverride()
      setPreviewPatch((p) => ({ ...p, clothes: undefined }))
      toast(rpc === 'buy_outfit' ? '구매하고 장착했어요' : '장착했어요')
    } catch (e) {
      toast(e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요')
    } finally {
      setBusy(false)
    }
  }

  async function actCustom(key: string, price: number, patch: Partial<EquippedCustom>) {
    const had = price === 0 || wOwned.includes(key)
    if (had) {
      useWardrobe.getState().equipSlot(patch)
      setPreviewPatch((p) => ({ ...p, ...patch }))
      toast('장착했어요')
      return
    }
    if (busy) return
    setBusy(true)
    try {
      await useWardrobe.getState().buyCustomItem(key, price, patch)
      setPreviewPatch((p) => ({ ...p, ...patch }))
      toast('구매하고 장착했어요')
    } catch (e) {
      toast(e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요')
    } finally {
      setBusy(false)
    }
  }

  /** 기분은 모두 무료라 누르면 바로 띄운다 */
  function pickMood(id: MoodId, name: string) {
    useWardrobe.getState().equipSlot({ mood: id })
    setPreviewPatch((p) => ({ ...p, mood: id }))
    toast(id === 'none' ? '기분을 내렸어요' : `오늘의 기분: ${name}`)
  }

  function renderActionBtn(has: boolean, equipped: boolean, price: number, onEquip: () => void, onBuy: () => void) {
    const lack = price - profile.talents
    if (equipped) return <button className="btn s" disabled onClick={(e) => e.stopPropagation()}>장착 중</button>
    if (has) return <button className="btn p" disabled={busy} onClick={(e) => { e.stopPropagation(); onEquip() }}>장착</button>
    return (
      <>
        <button className="btn p" disabled={busy || lack > 0} onClick={(e) => { e.stopPropagation(); onBuy() }}>구매 {price}</button>
        {lack > 0 && <em>달란트 {lack} 더 필요해요</em>}
      </>
    )
  }

  function renderAccessoryGrid<T extends string>(
    prefix: 'hand' | 'bag' | 'head',
    items: AccessoryItem<T>[],
    curEquipped: T | undefined,
    buildPatch: (id: T) => Partial<EquippedCustom>,
  ) {
    const activePreview = (previewCustom[prefix] as T | undefined) ?? 'none'
    const currentId = curEquipped ?? 'none'
    return (
      <div className="outfits">
        {items.map((item) => {
          const key = `${prefix}:${item.id}`
          const has = item.price === 0 || wOwned.includes(key)
          const equipped = currentId === item.id
          const selected = activePreview === item.id
          return (
            <div
              key={item.id}
              data-testid={`outfit-${prefix}-${item.id}`}
              className={`outfit${selected ? ' on' : ''}`}
              onClick={() => setPreviewPatch((p) => ({ ...p, ...buildPatch(item.id) }))}
            >
              <div className="swatch acc-swatch" style={{ background: item.color }}>
                <span className="acc-emoji">{ACC_ICON[item.id] ?? '✨'}</span>
                <i style={{ background: item.accent }} />
              </div>
              <b>{item.name}</b>
              <span className="acc-desc">{item.desc}</span>
              <span className="price">{item.price === 0 ? '무료' : `${item.price} 달란트`}</span>
              {renderActionBtn(
                has,
                equipped,
                item.price,
                () => void actCustom(key, 0, buildPatch(item.id)),
                () => void actCustom(key, item.price, buildPatch(item.id)),
              )}
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card wardrobe-card">
        <div className="wardrobe-top">
          <h2>아바타 꾸미기</h2>
          <div className="sub">달란트 {profile.talents}</div>
        </div>
        <Preview outfitId={selDbOutfit} custom={previewCustom} />
        <div className="shop-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              aria-label={t.label}
              title={t.label}
              className={`shop-tab${tab === t.id ? ' on' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.icon}
            </button>
          ))}
        </div>

        <div className="outfits-scroll">
          {tab === 'outfit' && (
            <div className="outfits">
              {dbOutfits.map((o) => {
                const has = o.price === 0 || ownedDb.includes(o.id)
                const equipped = !equippedCustom.clothes && profile.equipped_outfit === o.id
                const selected = !previewCustom.clothes && selDbOutfit === o.id
                return (
                  <div
                    key={o.id}
                    data-testid={`outfit-${o.id}`}
                    className={`outfit${selected ? ' on' : ''}`}
                    onClick={() => {
                      setSelDbOutfit(o.id)
                      setPreviewPatch((p) => ({ ...p, clothes: undefined }))
                    }}
                  >
                    <div className="swatch" style={{ background: o.body_color }}>
                      <i style={{ background: o.accent_color }} />
                    </div>
                    <b>{o.name}</b>
                    <span className="price">{o.price === 0 ? '무료' : `${o.price} 달란트`}</span>
                    {renderActionBtn(
                      has,
                      equipped,
                      o.price,
                      () => void actDb('equip_outfit', o.id),
                      () => void actDb('buy_outfit', o.id),
                    )}
                  </div>
                )
              })}
              {EXTRA_OUTFITS.map((o) => {
                const has = o.price === 0 || wOwned.includes(o.id)
                const equipped = equippedCustom.clothes === o.id
                const selected = previewCustom.clothes === o.id
                return (
                  <div
                    key={o.id}
                    data-testid={`outfit-${o.id}`}
                    className={`outfit${selected ? ' on' : ''}`}
                    onClick={() => setPreviewPatch((p) => ({ ...p, clothes: o.id }))}
                  >
                    <div className="swatch" style={{ background: o.body_color }}>
                      <i style={{ background: o.accent_color }} />
                    </div>
                    <b>{o.name}</b>
                    <span className="price">{o.price === 0 ? '무료' : `${o.price} 달란트`}</span>
                    {renderActionBtn(
                      has,
                      equipped,
                      o.price,
                      () => void actCustom(o.id, 0, { clothes: o.id }),
                      () => void actCustom(o.id, o.price, { clothes: o.id }),
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {tab === 'hair' && (
            <>
              <div className="hair-colors">
                {HAIR_COLORS.map((c) => {
                  const key = `haircol:${c.id}`
                  const has = c.price === 0 || wOwned.includes(key)
                  const active = (previewCustom.hairColor ?? equippedCustom.hairColor) === c.color
                  const ownedActive = equippedCustom.hairColor === c.color
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`hair-chip${active ? ' on' : ''}`}
                      title={`${c.name} (${c.price === 0 ? '무료' : `${c.price} 달란트`})`}
                      onClick={() => {
                        setPreviewPatch((p) => ({ ...p, hairColor: c.color }))
                        if (has || profile.talents >= c.price) void actCustom(key, c.price, { hairColor: c.color })
                        else toast(`달란트 ${c.price - profile.talents} 더 필요해요`)
                      }}
                    >
                      <span className="dot" style={{ background: c.color }} />
                      <span>{c.name}</span>
                      <small>{ownedActive ? '적용 중' : has ? '무료' : `${c.price}`}</small>
                    </button>
                  )
                })}
              </div>
              <div className="outfits">
                {HAIR_STYLES.map((h) => {
                  const has = h.price === 0 || wOwned.includes(h.id)
                  const equipped = equippedCustom.hair === h.id
                  const selected = previewCustom.hair === h.id
                  return (
                    <div
                      key={h.id}
                      data-testid={`outfit-hair-${h.id}`}
                      className={`outfit${selected ? ' on' : ''}`}
                      onClick={() => setPreviewPatch((p) => ({ ...p, hair: h.id }))}
                    >
                      <div className="swatch acc-swatch">
                        <span className="acc-emoji">💇</span>
                      </div>
                      <b>{h.name}</b>
                      <span className="acc-desc">{h.desc}</span>
                      <span className="price">{h.price === 0 ? '무료' : `${h.price} 달란트`}</span>
                      {renderActionBtn(
                        has,
                        equipped,
                        h.price,
                        () => void actCustom(h.id, 0, { hair: h.id }),
                        () => void actCustom(h.id, h.price, { hair: h.id }),
                      )}
                    </div>
                  )
                })}
              </div>
            </>
          )}

          {tab === 'hand' && renderAccessoryGrid('hand', HAND_ITEMS, equippedCustom.hand, (id) => ({ hand: id }))}
          {tab === 'bag' && renderAccessoryGrid('bag', BAG_ITEMS, equippedCustom.bag, (id) => ({ bag: id }))}
          {tab === 'head' && renderAccessoryGrid('head', HEAD_ITEMS, equippedCustom.head, (id) => ({ head: id }))}
          {tab === 'mood' && (
            <>
              <p className="mood-hint">오늘의 기분은? 누르면 바로 머리 위에 떠요 (모두 무료)</p>
              <div className="moods">
                {MOODS.map((m) => {
                  const on = (equippedCustom.mood ?? 'none') === m.id
                  return (
                    <button key={m.id} type="button" className={`mood${on ? ' on' : ''}`} aria-label={m.name} aria-pressed={on} onClick={() => pickMood(m.id, m.name)}>
                      {m.id === 'none' ? <span className="mood-none" /> : <MoodIcon id={m.id} size={44} />}
                      <b>{m.name}</b>
                      <small>{m.desc}</small>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>

        <div className="row">
          <button className="btn s" onClick={onClose}>닫기</button>
        </div>
      </div>
    </div>
  )
}
