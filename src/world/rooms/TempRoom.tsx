/**
 * 임시 방 (두란노 서점 앞 · 1F 서점 · 2F 카페): 바닥 + 기본 조명 + 돌아가는 문만.
 * Task 2(plaza)·Task 3(duranno·duranno2f)이 실제 공간으로 바꾼다.
 */
import { CHURCH, type RoomId } from '../../config/church'
import { PALETTE, hex } from '../palette'
import { BaseLights, Door } from './Lobby'

function TempRoom({ id }: { id: RoomId }) {
  const r = CHURCH.rooms[id]
  const { x, z, w, d } = r.floor
  return (
    <group>
      <BaseLights />
      <mesh rotation-x={-Math.PI / 2} position={[x, 0, z]}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color={hex(PALETTE.stone)} roughness={0.8} />
      </mesh>
      {r.doors.map((door) => {
        const south = door.at[1] > z
        return (
          <Door
            key={door.to}
            position={[door.at[0], south ? z + d / 2 : z - d / 2]}
            ry={south ? Math.PI : 0}
            kind="wood"
            label={CHURCH.rooms[door.to].name}
          />
        )
      })}
    </group>
  )
}

export const PlazaTemp = () => <TempRoom id="plaza" />
export const DurannoTemp = () => <TempRoom id="duranno" />
export const Duranno2FTemp = () => <TempRoom id="duranno2f" />
