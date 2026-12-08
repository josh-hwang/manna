import { Canvas } from '@react-three/fiber'
import { MirrorBudget } from './rooms/feat/sojeong/glassReflect'
import Effects from './Effects'
import { QUALITY, detectQuality } from './quality'
import { useMemo, useState } from 'react'
import type * as THREE from 'three'
import type { RoomId } from '../config/church'
import { usePlayer } from '../state/player'
import { useStartPlace } from '../state/useStartPlace'
import { useProfile } from '../state/profile'
import { useUi } from '../state/ui'
import { setupRenderer, getTimeOfDay } from './renderer'

const TIME_BG: Record<string, string> = {
  sunrise: '#1a1208',
  day: '#15120f',
  sunset: '#140a06',
  night: '#040406',
}
function TimeBackground() {
  const color = TIME_BG[getTimeOfDay()] || '#15120f'
  return <color attach="background" args={[color]} />
}
import { defaultLook } from './avatar/blocky'
import { ActionButton, JumpButton, Joystick, PlayerController, SeatBar, useKeyboard, type ActionSpot } from './Controls'
import OtherPlayers from './OtherPlayers'
import { areaOf, placeLabel } from './place'
import LobbyHall from './rooms/lobby/LobbyHall'
import { BULLETIN_BOARDS, CLOSED_DOORS, WEST_H, TREE_SPOT, closedSpot, constrainLobbyCamera } from './rooms/lobby/layout'
import BulletinPanel from '../bulletin/BulletinPanel'
import { useBulletin } from '../bulletin/bulletin'
import Lobby2F from './rooms/lobby2f/Lobby2F'
import Sarang2F from './rooms/sarang2f/Sarang2F'
import HwapyeongHall from './rooms/hwapyeong/HwapyeongHall'
import JoyHall from './rooms/joy/JoyHall'
import Outside from './rooms/outside/Outside'
import { constrainOutsideCamera } from './rooms/outside/layout'
import { CEIL as JOY_CEIL, constrainJoyCamera } from './rooms/joy/layout'
import { CEIL as HWAPYEONG_CEIL, constrainHwapyeongCamera } from './rooms/hwapyeong/layout'
import { H as SARANG2F_H, constrainSarang2FCamera } from './rooms/sarang2f/layout'
import { H as LOBBY2F_H, constrainLobby2FCamera } from './rooms/lobby2f/layout'
import { toast } from '../ui/Toast'
import Cafe from './rooms/cafe/Cafe'
import { CEIL as CAFE_CEIL, constrainCafeCamera } from './rooms/cafe/layout'
import FoyerHall from './rooms/foyer/FoyerHall'
import { CEIL as FOYER_CEIL, constrainFoyerCamera } from './rooms/foyer/layout'
import { FOYER_SPOTS } from './rooms/foyer/spots'
import { PLAZA_SPOTS } from './rooms/plaza/spots'
import Plaza from './rooms/plaza/Plaza'
import { constrainPlazaCamera } from './rooms/plaza/layout'
import Duranno1F from './rooms/duranno/Duranno1F'
import Duranno2F from './rooms/duranno/Duranno2F'
import { CEIL_1F as DURANNO_CEIL, H2 as DURANNO2F_CEIL, constrainDuranno1FCamera, constrainDuranno2FCamera } from './rooms/duranno/layout'
import CafePass from './rooms/cafepass/CafePass'
import HpStair from './rooms/feat/sojeong/hpstair/HpStair'
import SarangStair from './rooms/feat/sojeong/sarangstair/SarangStair'
import { constrainSsCamera } from './rooms/feat/sojeong/sarangstair/layout'
import { KumnuriHall, MideumHall, OnyuHall } from './rooms/feat/sojeong/halls/Halls'
import { KUM, MIDEUM, ONYU, constrainKumCamera, constrainMideumCamera, constrainOnyuCamera } from './rooms/feat/sojeong/halls/layout'
import { constrainHpCamera } from './rooms/feat/sojeong/hpstair/layout'
import { HP_SPOTS } from './rooms/feat/sojeong/hpstair/spots'
import { constrainPassCamera } from './rooms/cafepass/layout'
import B2Concourse from './rooms/b2/B2Concourse'
import { CEIL as B2_CEIL, constrainB2Camera } from './rooms/b2/layout'
import { B2_SPOTS } from './rooms/b2/spots'
import DreamHall from './rooms/dream/DreamHall'
import { CEIL as DREAM_CEIL, constrainDreamCamera } from './rooms/dream/layout'
import { DREAM_SPOTS } from './rooms/dream/spots'
import VisionAHall from './rooms/visionA/VisionAHall'
import { CEIL as VISION_A_CEIL, constrainVisionACamera } from './rooms/visionA/layout'
import VisionBHall from './rooms/visionB/VisionBHall'
import { CEIL as VISION_B_CEIL, constrainVisionBCamera } from './rooms/visionB/layout'
import SharonHall from './rooms/sharon/SharonHall'
import { CEIL as SHARON_CEIL, constrainSharonCamera } from './rooms/sharon/layout'
import B2Parking from './rooms/b2parking/B2Parking'
import { CEIL as B2_PARKING_CEIL, constrainB2ParkingCamera } from './rooms/b2parking/layout'
import TrinityHall from './rooms/trinity/TrinityHall'
import { CEIL as TRINITY_CEIL, constrainTrinityCamera } from './rooms/trinity/layout'
import { TRINITY_SPOTS } from './rooms/trinity/spots'
import ZionHall, { ZION_SPOTS } from './rooms/zion/ZionHall'
import { CEIL as ZION_CEIL, constrainZionCamera } from './rooms/zion/layout'
import ChungseongHall, { CHUNGSEONG_SPOTS } from './rooms/chungseong/ChungseongHall'
import { CEIL as CHUNGSEONG_CEIL, constrainChungseongCamera } from './rooms/chungseong/layout'
import JdsHall, { JDS_SPOTS } from './rooms/jds/JdsHall'
import { CEIL as JDS_CEIL, constrainJdsCamera } from './rooms/jds/layout'
import CoffeeMenu from '../cafe/CoffeeMenu'
import TreePanel from '../tree/TreePanel'
import PrayerBoard from '../ui/PrayerBoard'
import SpeechBar from '../ui/SpeechBar' // 🙌 표현하기 (말하기 + 아멘·기도·찬양·샬롬) — 전체 채팅바와 함께 쓴다
import { NpcBubbles } from './SpeechBubble'
import MiniMap from '../ui/MiniMap'
import SeongyoHall from './rooms/seongyo/SeongyoHall'
import { SKY_CEIL as SEONGYO_CEIL, constrainSeongyoCamera } from './rooms/seongyo/layout'
import { useTreeLetters } from '../tree/letters'
import { CAFE_SPOTS } from '../cafe/spots'
import QtPanel, { useQtPanel } from '../qt/QtPanel'
import { QT_SPOTS } from '../qt/spots'
import MentoringPanel from '../mentoring/MentoringPanel'
import { useMentoring } from '../mentoring/mentoring'
import { mentorSpots } from '../mentoring/spots'
import { isPreview } from '../state/previewData'
import SarangHall, { SarangSeatExtra } from './rooms/sarang/SarangHall'
import { SCREEN_SPOT, SEAT_SPOT, constrainSarangCamera, seatedCameraAt } from './rooms/sarang/layout'
import { usePeers } from '../net/presence'
import { prayerSeatFor, seatFor } from './seats'
import { seatSpots } from './rooms/feat/sojeong/sarangSeatSpots'
import { joySeatSpots } from './rooms/feat/sojeong/joySeats'
import AttendanceButton from '../rewards/AttendanceButton'
import PrayerTimer from '../rewards/PrayerTimer'
import { Toaster } from '../ui/Toast'
import SermonPicker from '../worship/SermonPicker'
import GuidePanel from '../ui/GuidePanel'
import DeskChat, { useDeskChat } from './rooms/feat/sojeong/desk/DeskChat'
import ChatWindow from './rooms/feat/sojeong/chat/ChatWindow'
import JuboPanel from './rooms/feat/sojeong/jubo/JuboPanel'
import { JUBO_SPOTS, useJubo } from './rooms/feat/sojeong/jubo/jubo'
import { peerChatSpots } from './rooms/feat/sojeong/chat/peerSpots'
import { npcChatSpots } from './rooms/feat/sojeong/npc/npcSpots'
import { GREET_POINT } from './rooms/feat/sojeong/welcome'
import GuideArrows from './GuideArrows'
import RoomWarmup from './RoomWarmup'
import { isSarangHall } from './seamless'
// SettingsToggle removed — all in ☰ menu
// AmbientSound integrated into SettingsToggle
import HUD from '../ui/HUD'
import OnlinePanel from '../ui/OnlinePanel'
import GlobalChat from '../ui/GlobalChat'
import GroupRoom from '../ui/GroupRoom'
import { badgesFor } from '../ui/badges'
import { WORSHIP_ROOMS, WorshipPanel } from '../worship/WorshipScreen'
import { useWorship } from '../worship/worship'

interface RoomView {
  ceiling: number
  Scene: () => JSX.Element
  spots: ActionSpot[]
  /** 앉았을 때 내 자리 기준 고정 카메라 (없으면 3인칭 유지) */
  seatedCamera?: (seat: [number, number]) => { position: [number, number, number]; lookAt: [number, number, number] }
  /** 방 전용 카메라 제한 */
  constrainCamera?: (cam: THREE.Vector3, px: number, pz: number) => void
  /** 카메라가 내 캐릭터 너머 앞쪽을 본다 (강당 무대) */
  lookAhead?: { ahead: number; y: number }
  /** 앉은 동안 하단 바에 더할 버튼 */
  SeatExtra?: () => JSX.Element
}

/** 사랑홀 하단 바: 앉으면 예배 도구, 무릎 꿇으면 기도 타이머 */
function SanctuarySeatExtra() {
  const kneeling = usePlayer((s) => s.pose === 'kneel')
  return kneeling ? <PrayerTimer /> : <SarangSeatExtra />
}

/** 커피숍 하단 바: QT 중이면 QT 패널, 양육 중이면 양육 패널 다시 열기 */
function CafeSeatExtra() {
  const qt = usePlayer((s) => s.qt)
  const mentoring = useMentoring((s) => !!s.session)
  if (mentoring) return <button onClick={() => useMentoring.getState().showPanel()}>🤝 양육</button>
  return qt ? <button onClick={() => useQtPanel.getState().show()}>📖 QT</button> : <></>
}

const myId = () => useProfile.getState().profile?.id ?? ''

const ROOMS: Record<RoomId, RoomView> = {
  // 카메라 높이 제한은 constrainLobbyCamera 가 위치별로 한다(발코니 밑 4.6 / 복층 9). ceiling 은 기본 클램프 전용이라 쓰이지 않는다 — 복층 높이로 둔다
  lobby: {
    ceiling: WEST_H,
    Scene: LobbyHall,
    // 약도의 다른 방: 이름 붙은 문 앞 '준비 중'
    spots: [
      // 바닥 둥근 무늬 가운데 크리스마스트리: 편지 쓰고 걸기 · 걸린 편지 읽기
      { x: TREE_SPOT[0], z: TREE_SPOT[1], radius: 2.6, label: '🎄 트리에 편지 걸기', run: () => useTreeLetters.getState().show() },
      ...BULLETIN_BOARDS.map((b) => ({ x: b.spot[0], z: b.spot[1], radius: 2.6, label: b.label, run: () => useBulletin.getState().open() })),
      // 정문 양옆 하얀 주보 테이블: 안내위원에게 주보 받기 (소정 작업, 사용자 요청)
      ...JUBO_SPOTS.map(([x, z]) => ({ x, z, radius: 1.6, label: '📄 주보 받기', run: () => { useJubo.getState().receive(); toast('📄 주보를 받았어요') } })),
      ...CLOSED_DOORS.map((c) => {
        const [x, z] = closedSpot(c.x)
        return { x, z, label: `${c.name} (준비 중)`, run: () => toast(`${c.name}은(는) 준비 중이에요`) }
      }),
    ],
    constrainCamera: constrainLobbyCamera,
  },
  lobby2f: { ceiling: LOBBY2F_H, Scene: Lobby2F, spots: [], constrainCamera: constrainLobby2FCamera },
  // 2층 장의자 · 3층 주황 의자: 줄마다 통로 끝 '이 줄에 앉기' (소정 작업)
  // 앉으면 1층처럼 예배 영상 패널 · [말씀] [설교 선택] (사용자 요청)
  sanctuary2f: { ceiling: SARANG2F_H, Scene: Sarang2F, spots: seatSpots('sanctuary2f'), constrainCamera: constrainSarang2FCamera, SeatExtra: SarangSeatExtra },
  hwapyeong: { ceiling: HWAPYEONG_CEIL, Scene: HwapyeongHall, spots: [], constrainCamera: constrainHwapyeongCamera },
  // 강당: 카메라를 낮게 두고 내 캐릭터 너머 무대 위(높이 1.8)를 본다
  outside: { ceiling: 40, Scene: Outside, spots: [], constrainCamera: constrainOutsideCamera },
  // 극장 의자: 줄 사이 통로에서 '이 줄에 앉기' (소정 작업)
  joy: { ceiling: JOY_CEIL, Scene: JoyHall, spots: joySeatSpots(), constrainCamera: constrainJoyCamera, lookAhead: { ahead: 8, y: 1.9 } },
  sanctuary: {
    ceiling: 17,
    Scene: SarangHall,
    spots: [
      {
        x: SEAT_SPOT.x,
        z: SEAT_SPOT.z,
        label: '자리에 앉아 예배드리기',
        run() {
          usePlayer.setState({ pos: seatFor('sanctuary', myId()), facing: Math.PI })
          usePlayer.getState().sit()
        },
      },
      {
        // 큰 왼쪽 스크린 아래 (강단 앞 통로)
        x: SCREEN_SPOT.x,
        z: SCREEN_SPOT.z,
        label: '설교 선택',
        run() {
          useWorship.getState().openPicker()
        },
      },
      {
        // 강단 계단 앞 한 줄: 비어 있는 가까운 자리에 무릎 꿇는다
        x: 0,
        z: 1.6,
        radius: 2.6,
        label: '강단 앞에서 무릎 꿇고 기도하기',
        run() {
          const { pos } = usePlayer.getState()
          const occupied = Object.values(usePeers.getState().peers)
            .filter((p) => p.pose === 'kneel')
            .map((p): [number, number] => [p.pos[0], p.pos[1]])
          usePlayer.setState({ pos: prayerSeatFor(myId(), occupied, pos), facing: Math.PI })
          usePlayer.getState().kneel()
        },
      },
      // 1층 모든 장의자: 줄마다 통로 끝 '이 줄에 앉기' (소정 작업, 사용자 요청)
      ...seatSpots('sanctuary'),
    ],
    seatedCamera: ([x, z]) => seatedCameraAt(x, z),
    constrainCamera: constrainSarangCamera,
    SeatExtra: SanctuarySeatExtra,
  },
  cafe: {
    ceiling: CAFE_CEIL.out,
    Scene: Cafe,
    // 양육 테이블 spot 은 양육자 여부에 따라 World 에서 더한다 (mentorSpots)
    spots: [...CAFE_SPOTS, ...QT_SPOTS],
    constrainCamera: constrainCafeCamera,
    SeatExtra: CafeSeatExtra,
  },
  // + Information 데스크 앞 '안내데스크에 물어보기' (소정 작업: 묻는 곳의 길을 알려 준다)
  foyer: {
    ceiling: FOYER_CEIL, Scene: FoyerHall, constrainCamera: constrainFoyerCamera,
    spots: [...FOYER_SPOTS, { x: GREET_POINT[0], z: GREET_POINT[1], radius: 2.4, label: '안내데스크에 물어보기', run: () => useDeskChat.getState().show() }],
  },
  // 바깥: 카메라 높이는 constrainPlazaCamera 가 지붕 밑/광장 위로 나눠 제한한다. ceiling 은 기본 클램프 전용 — 광장 위 높이로
  plaza: { ceiling: 9, Scene: Plaza, spots: PLAZA_SPOTS, constrainCamera: constrainPlazaCamera },
  // 두란노 서점 1F · 2F 카페 (사용자 시안 포팅, 상호작용 없음). 카메라 높이는 constrain 함수가 구역별로 제한한다
  duranno: { ceiling: DURANNO_CEIL, Scene: Duranno1F, spots: [], constrainCamera: constrainDuranno1FCamera },
  duranno2f: { ceiling: DURANNO2F_CEIL, Scene: Duranno2F, spots: [], constrainCamera: constrainDuranno2FCamera },
  // 커피숍 앞 통로: 카메라 높이는 constrainPassCamera 가 복도(낮은 천장)/계단실(유리 지붕)로 나눠 제한한다. ceiling 은 기본 클램프 전용
  cafepass: { ceiling: 9, Scene: CafePass, spots: [], constrainCamera: constrainPassCamera },
  // 화평홀 옆 계단실 (B1 ↔ 1F): 카메라는 constrainHpCamera 가 계단실 벽 안·내 발 위로 제한한다
  hpstair: { ceiling: 14, Scene: HpStair, spots: HP_SPOTS, constrainCamera: constrainHpCamera },
  // 사랑홀 가는 계단 (남, B1 ↔ 1F)
  sarangstair: { ceiling: 14, Scene: SarangStair, spots: [], constrainCamera: constrainSsCamera },
  // B1 온유홀 · 믿음홀 · 꿈누리홀 (사용자 영상)
  onyu: { ceiling: ONYU.CEIL - 0.2, Scene: OnyuHall, spots: [], constrainCamera: constrainOnyuCamera },
  mideum: { ceiling: MIDEUM.SPRING + 0.8, Scene: MideumHall, spots: [], constrainCamera: constrainMideumCamera },
  kumnuri: { ceiling: KUM.CEIL - 0.2, Scene: KumnuriHall, spots: [], constrainCamera: constrainKumCamera },
  // B2 지하 2층: 식당·로비 복도, 드림홀, 비전홀A/B, 샤론홀, B2주차장, 트리니티 학생식당, 시온홀, 충성홀, JDS홀
  b2: { ceiling: B2_CEIL, Scene: B2Concourse, spots: B2_SPOTS, constrainCamera: constrainB2Camera },
  dream: { ceiling: DREAM_CEIL.out, Scene: DreamHall, spots: DREAM_SPOTS, constrainCamera: constrainDreamCamera },
  visionA: { ceiling: VISION_A_CEIL, Scene: VisionAHall, spots: [], constrainCamera: constrainVisionACamera },
  visionB: { ceiling: VISION_B_CEIL, Scene: VisionBHall, spots: [], constrainCamera: constrainVisionBCamera },
  sharon: { ceiling: SHARON_CEIL, Scene: SharonHall, spots: [], constrainCamera: constrainSharonCamera },
  b2parking: { ceiling: B2_PARKING_CEIL, Scene: B2Parking, spots: [], constrainCamera: constrainB2ParkingCamera },
  trinity: { ceiling: TRINITY_CEIL, Scene: TrinityHall, spots: TRINITY_SPOTS, constrainCamera: constrainTrinityCamera },
  zion: { ceiling: ZION_CEIL, Scene: ZionHall, spots: ZION_SPOTS, constrainCamera: constrainZionCamera },
  chungseong: { ceiling: CHUNGSEONG_CEIL, Scene: ChungseongHall, spots: CHUNGSEONG_SPOTS, constrainCamera: constrainChungseongCamera },
  jds: { ceiling: JDS_CEIL, Scene: JdsHall, spots: JDS_SPOTS, constrainCamera: constrainJdsCamera },
  // 선교동 두란노홀 (영상). 카메라 높이는 constrainSeongyoCamera 가 실내/바깥으로 나눠 제한한다
  seongyo: { ceiling: SEONGYO_CEIL, Scene: SeongyoHall, spots: [], constrainCamera: constrainSeongyoCamera },
}

/** 3D 교회: 지금 방 + 내 캐릭터 + 조작 UI */
export default function World() {
  const profile = useProfile((s) => s.profile)!
  const room = usePlayer((s) => s.room)
  const seated = usePlayer((s) => s.seated)
  const pose = usePlayer((s) => s.pose)
  const qt = usePlayer((s) => s.qt)
  const paused = useUi((s) => s.modals > 0)
  const isMentor = useProfile((s) => s.isMentor)
  const table = useMentoring((s) => s.session?.table)
  const look = useMemo(() => defaultLook(profile.id), [profile.id])
  const view = ROOMS[room]
  const [quality] = useState(detectQuality)
  // 방을 옮기면 새 방 셰이더를 다 준비할 때까지 3D 그리기를 잠깐 멈춘다 (RoomWarmup)
  const [readyRoom, setReadyRoom] = useState(room)
  // 사랑홀 1층↔2층은 같은 장면이라 가리지 않는다
  const inHall = isSarangHall(room)
  const warming = readyRoom !== room && !(inHall && isSarangHall(readyRoom))
  const viewMode = usePlayer((s) => s.viewMode)
  // 같은 방 사람들 (id 목록이 바뀔 때만 다시) — 가까이 가면 '💬 대화하기' (소정 작업)
  const peerIds = usePeers((s) => Object.keys(s.peers).sort().join(','))
  const spots = useMemo(
    () => [
      ...(room === 'cafe' ? [...view.spots, ...mentorSpots(isMentor, isPreview(import.meta.env))] : view.spots),
      ...peerChatSpots(peerIds ? peerIds.split(',') : []),
      ...npcChatSpots(room), // 서 있는 사람들 (광장·주차장·복도)
    ],
    [room, view, isMentor, peerIds],
  )
  const seatCam = useMemo(
    // 고정 시점은 사랑홀에 앉았을 때 1인칭일 때만 (무릎 꿇고 기도할 때·3인칭일 때는 앉은 내 모습을 본다 — 사용자 요청 '앉았는데 서 있는 것 같다').
    // 실제로 앉은 자리(어느 줄이든)에서 본다
    () => (view.seatedCamera && pose === 'sit' && viewMode === 'first' ? view.seatedCamera(usePlayer.getState().pos) : undefined),
    [view, profile.id, pose, viewMode],
  )
  // 방 안 영역(2F 41 세미나실)은 문자열로 골라 걸을 때마다 다시 그리지 않는다
  const area = usePlayer((s) => areaOf(s.room, s.pos))
  const place = placeLabel(room, pose, { qt, table: pose === 'sit' ? table : undefined, area })
  useKeyboard()
  useStartPlace()

  return (
    <div className={`world${seated ? ' seated' : ''}`}>
      <Canvas
        legacy
        dpr={QUALITY[quality].dpr}
        camera={{ fov: 62, near: 0.1, far: 140, position: [0, 4.2, 9] }}
        // 효과(AO·빛번짐)를 쓰면 다듬기는 SMAA 가 맡는다
        gl={{ antialias: !QUALITY[quality].ao, powerPreference: 'high-performance', stencil: false }}
        onCreated={setupRenderer}
        // 모달(상점·보물창고·설교 선택·말씀)이 열려 있으면 3D를 멈춘다
        frameloop={paused || warming ? 'never' : 'always'}
      >
        <TimeBackground />
        {/* 사랑홀 1층·2층은 하나의 장면을 높이만 바꿔 계속 쓴다 (계단을 오를 때 끊기지 않게) */}
        {inHall ? <Sarang2F key="scene-sarang" upstairs={room === 'sanctuary2f'} /> : <view.Scene key={`scene-${room}`} />}
        <NpcBubbles room={room} />
        <GuideArrows />
        {/* 유리문 비침: 내 앞 가까운 유리문만 (화질 낮은 기기는 한 장) — 소정 작업 */}
        <MirrorBudget maxOn={quality === 'low' ? 1 : 2} />
        <OtherPlayers key={`peers-${room}`} />
        {/* 빛·그림자·재질 (기기에 맞춰 자동) */}
        <Effects quality={quality} room={inHall ? 'sanctuary' : room} />
        <PlayerController
          nickname={profile.nickname ?? ''}
          outfitId={profile.equipped_outfit}
          badges={badgesFor(profile)}
          look={look}
          spots={spots}
          ceiling={view.ceiling}
          seatedCamera={seatCam}
          constrainCamera={view.constrainCamera}
          lookAhead={view.lookAhead}
        />
        <RoomWarmup room={room} composer={!!(QUALITY[quality].ao || QUALITY[quality].bloom)} onReady={setReadyRoom} />
      </Canvas>
      <div className={`room-fade${warming ? ' on' : ''}`} />
      {!seated && (
        <div className="top">
          {/* 장소가 바뀔 때마다 갈색 이름표가 또렷이 떴다가 서서히 사라진다 (사용자 요청) — key 가 바뀌면 애니메이션이 처음부터 */}
          <div key={`${place.tag}|${place.name}`} className="pill place" role="status" aria-live="polite">
            <b>{place.tag}</b>
            {place.name}
          </div>
        </div>
      )}
      {!seated && <MiniMap />}
      {!seated && <GuidePanel />}
      <DeskChat />
      <ChatWindow />
      <JuboPanel />
      {!seated && <HUD />}
      {!seated && <OnlinePanel />}
      <GlobalChat />
      <GroupRoom />
      <Toaster />
      <AttendanceButton />
      {(WORSHIP_ROOMS as readonly string[]).includes(room) && (
        <>
          <WorshipPanel />
          <SermonPicker />
        </>
      )}
      {room === 'lobby' && (
        <>
          <TreePanel />
          <PrayerBoard />
          <BulletinPanel />
        </>
      )}
      {room === 'cafe' && (
        <>
          <CoffeeMenu />
          <QtPanel />
          <MentoringPanel />
        </>
      )}
      {seated ? (
        <SeatBar>{view.SeatExtra && <view.SeatExtra />}</SeatBar>
      ) : (
        <>
          <ActionButton />
          <Joystick />
          <JumpButton />
          {/* 아멘·기도·찬양·샬롬 몸짓은 🙌 표현하기 안으로 합쳤다 (소정 작업, 사용자 요청 — main 의 세로 버튼 대신 이것을 쓴다) */}
          <SpeechBar />
          <div className="hint">
            드래그: 시점 회전 · 탭: 그 자리로 이동
            <br />
            WASD/방향키 · Space: 점프(2단·꾹 누르면 연속) · E: 상호작용 · V: 시점 전환
          </div>
        </>
      )}
    </div>
  )
}
