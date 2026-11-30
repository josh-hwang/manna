/** 의복 상점: 위에 선택한 의복 3D 미리보기 하나(WebGL 컨텍스트 1개) + 카드(색 견본) + 구매/장착 */
import { Canvas } from '@react-three/fiber'
import { useMemo, useState } from 'react'
import { Avatar, defaultLook } from '../world/avatar/Avatar'
import { setupRenderer } from '../world/renderer'
import { useProfile } from '../state/profile'
import { toast } from './Toast'
import { useModalClose } from './useModalClose'

function Preview({ outfitId }: { outfitId: string }) {
  const id = useProfile((s) => s.profile!.id)
  const nickname = useProfile((s) => s.profile!.nickname ?? '')
  const look = useMemo(() => defaultLook(id), [id])
  return (
    <div className="preview" data-testid="outfit-preview">
      <Canvas
        legacy
        dpr={1}
        camera={{ fov: 35, position: [0, 1.2, 4.2] }}
        onCreated={(st) => {
          setupRenderer(st)
          st.camera.lookAt(0, 1, 0)
        }}
      >
        <ambientLight intensity={0.9} />
        <directionalLight position={[2, 4, 3]} intensity={0.8} />
        <Avatar nickname={nickname} outfitId={outfitId} look={look} position={[0, 0]} facing={0.4} walking={false} />
      </Canvas>
    </div>
  )
}

export default function OutfitShop({ onClose }: { onClose: () => void }) {
  const profile = useProfile((s) => s.profile)!
  const owned = useProfile((s) => s.owned)
  const outfits = useProfile((s) => s.outfits)
  const [sel, setSel] = useState(profile.equipped_outfit)
  const [busy, setBusy] = useState(false)
  useModalClose(onClose)

  async function act(rpc: 'buy_outfit' | 'equip_outfit', id: string) {
    if (busy) return
    setBusy(true)
    try {
      await useProfile.getState().applyRpc(rpc, { p_outfit_id: id })
      if (rpc === 'buy_outfit') toast('구매했어요')
    } catch (e) {
      toast(e instanceof Error ? e.message : '잠시 후 다시 시도해 주세요')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card">
        <h2>의복 상점</h2>
        <div className="sub">달란트 {profile.talents}</div>
        <Preview outfitId={sel} />
        <div className="outfits">
          {outfits.map((o) => {
            const has = o.price === 0 || owned.includes(o.id)
            const equipped = profile.equipped_outfit === o.id
            const lack = o.price - profile.talents
            return (
              <div
                key={o.id}
                data-testid={`outfit-${o.id}`}
                className={`outfit${sel === o.id ? ' on' : ''}`}
                onClick={() => setSel(o.id)}
              >
                <div className="swatch" style={{ background: o.body_color }}>
                  <i style={{ background: o.accent_color }} />
                </div>
                <b>{o.name}</b>
                <span className="price">{o.price === 0 ? '무료' : `${o.price} 달란트`}</span>
                {equipped ? (
                  <button className="btn s" disabled onClick={(e) => e.stopPropagation()}>장착 중</button>
                ) : has ? (
                  <button className="btn p" disabled={busy} onClick={(e) => { e.stopPropagation(); void act('equip_outfit', o.id) }}>장착</button>
                ) : (
                  <>
                    <button className="btn p" disabled={busy || lack > 0} onClick={(e) => { e.stopPropagation(); void act('buy_outfit', o.id) }}>구매 {o.price}</button>
                    {lack > 0 && <em>달란트 {lack} 더 필요해요</em>}
                  </>
                )}
              </div>
            )
          })}
        </div>
        <div className="row">
          <button className="btn s" onClick={onClose}>닫기</button>
        </div>
      </div>
    </div>
  )
}
