export type Mode = 'play' | 'career' | 'team' | 'season' | 'w';
export type Difficulty = 'rookie' | 'pro' | 'allstar';
export type Venue = 'arena' | 'park';
export type Camera = 'broadcast' | 'courtside';

export interface Team {
  id: string; city: string; name: string; short: string; color: string; secondary: string;
  rating: number; arena: string; logo: string; league: 'south' | 'north';
  roster: { name: string; number: number; rating: number }[];
}

export const TEAMS: Team[] = [
  {
    "id": "copper",
    "city": "구리골",
    "name": "불꽃장인",
    "short": "구리",
    "color": "#b46b42",
    "secondary": "#faf0d9",
    "rating": 88,
    "arena": "구리골 마을 체육관",
    "logo": "copper",
    "league": "south",
    "roster": [
      {
        "name": "강민준",
        "number": 7,
        "rating": 96
      },
      {
        "name": "윤지호",
        "number": 8,
        "rating": 93
      },
      {
        "name": "임서준",
        "number": 9,
        "rating": 90
      },
      {
        "name": "문서연",
        "number": 10,
        "rating": 87
      },
      {
        "name": "구하윤",
        "number": 11,
        "rating": 84
      }
    ]
  },
  {
    "id": "bluehaven",
    "city": "푸른항",
    "name": "연날리기",
    "short": "푸른",
    "color": "#3158b5",
    "secondary": "#d38e5e",
    "rating": 89,
    "arena": "푸른항 마을 체육관",
    "logo": "bluehaven",
    "league": "south",
    "roster": [
      {
        "name": "문지호",
        "number": 10,
        "rating": 95
      },
      {
        "name": "구서준",
        "number": 11,
        "rating": 92
      },
      {
        "name": "류서연",
        "number": 12,
        "rating": 89
      },
      {
        "name": "안하윤",
        "number": 13,
        "rating": 86
      },
      {
        "name": "풍지우",
        "number": 14,
        "rating": 83
      }
    ]
  },
  {
    "id": "millsteps",
    "city": "방앗길",
    "name": "베짜기",
    "short": "방앗",
    "color": "#b18658",
    "secondary": "#91b4d6",
    "rating": 90,
    "arena": "방앗길 마을 체육관",
    "logo": "millsteps",
    "league": "south",
    "roster": [
      {
        "name": "안서준",
        "number": 13,
        "rating": 94
      },
      {
        "name": "풍서연",
        "number": 14,
        "rating": 91
      },
      {
        "name": "복하윤",
        "number": 15,
        "rating": 88
      },
      {
        "name": "배지우",
        "number": 16,
        "rating": 85
      },
      {
        "name": "단채원",
        "number": 17,
        "rating": 82
      }
    ]
  },
  {
    "id": "claymarket",
    "city": "흙장터",
    "name": "달리기꾼",
    "short": "흙장",
    "color": "#775099",
    "secondary": "#faf0d9",
    "rating": 91,
    "arena": "흙장터 마을 체육관",
    "logo": "claymarket",
    "league": "south",
    "roster": [
      {
        "name": "배서연",
        "number": 16,
        "rating": 96
      },
      {
        "name": "단하윤",
        "number": 17,
        "rating": 93
      },
      {
        "name": "렌지우",
        "number": 18,
        "rating": 90
      },
      {
        "name": "관채원",
        "number": 19,
        "rating": 87
      },
      {
        "name": "솔도현",
        "number": 20,
        "rating": 84
      }
    ]
  },
  {
    "id": "wrencourt",
    "city": "지붕마당",
    "name": "혜성",
    "short": "지붕",
    "color": "#b46b42",
    "secondary": "#d38e5e",
    "rating": 92,
    "arena": "지붕마당 마을 체육관",
    "logo": "wrencourt",
    "league": "south",
    "roster": [
      {
        "name": "관하윤",
        "number": 19,
        "rating": 95
      },
      {
        "name": "솔지우",
        "number": 20,
        "rating": 92
      },
      {
        "name": "반채원",
        "number": 21,
        "rating": 89
      },
      {
        "name": "강도현",
        "number": 22,
        "rating": 86
      },
      {
        "name": "윤유나",
        "number": 23,
        "rating": 83
      }
    ]
  },
  {
    "id": "apricot",
    "city": "살구언덕",
    "name": "제비",
    "short": "살구",
    "color": "#3158b5",
    "secondary": "#91b4d6",
    "rating": 93,
    "arena": "살구언덕 마을 체육관",
    "logo": "apricot",
    "league": "south",
    "roster": [
      {
        "name": "강지우",
        "number": 22,
        "rating": 94
      },
      {
        "name": "윤채원",
        "number": 23,
        "rating": 91
      },
      {
        "name": "임도현",
        "number": 24,
        "rating": 88
      },
      {
        "name": "문유나",
        "number": 25,
        "rating": 85
      },
      {
        "name": "구주원",
        "number": 26,
        "rating": 82
      }
    ]
  },
  {
    "id": "slatequay",
    "city": "돌판부두",
    "name": "물결표",
    "short": "돌판",
    "color": "#b18658",
    "secondary": "#faf0d9",
    "rating": 94,
    "arena": "돌판부두 마을 체육관",
    "logo": "slatequay",
    "league": "south",
    "roster": [
      {
        "name": "문채원",
        "number": 25,
        "rating": 96
      },
      {
        "name": "구도현",
        "number": 26,
        "rating": 93
      },
      {
        "name": "류유나",
        "number": 27,
        "rating": 90
      },
      {
        "name": "안주원",
        "number": 28,
        "rating": 87
      },
      {
        "name": "풍시우",
        "number": 29,
        "rating": 84
      }
    ]
  },
  {
    "id": "glassyard",
    "city": "등불골",
    "name": "종이새",
    "short": "등불",
    "color": "#775099",
    "secondary": "#d38e5e",
    "rating": 95,
    "arena": "등불골 마을 체육관",
    "logo": "glassyard",
    "league": "south",
    "roster": [
      {
        "name": "안도현",
        "number": 28,
        "rating": 95
      },
      {
        "name": "풍유나",
        "number": 29,
        "rating": 92
      },
      {
        "name": "복주원",
        "number": 30,
        "rating": 89
      },
      {
        "name": "배시우",
        "number": 31,
        "rating": 86
      },
      {
        "name": "단리오",
        "number": 32,
        "rating": 83
      }
    ]
  },
  {
    "id": "northloom",
    "city": "북쪽베틀",
    "name": "길잡이",
    "short": "북베",
    "color": "#b46b42",
    "secondary": "#91b4d6",
    "rating": 96,
    "arena": "북쪽베틀 마을 체육관",
    "logo": "northloom",
    "league": "north",
    "roster": [
      {
        "name": "배유나",
        "number": 31,
        "rating": 94
      },
      {
        "name": "단주원",
        "number": 32,
        "rating": 91
      },
      {
        "name": "렌시우",
        "number": 33,
        "rating": 88
      },
      {
        "name": "관리오",
        "number": 34,
        "rating": 85
      },
      {
        "name": "솔민준",
        "number": 35,
        "rating": 82
      }
    ]
  },
  {
    "id": "lanternend",
    "city": "나루터 계단",
    "name": "새벽빛",
    "short": "나루",
    "color": "#3158b5",
    "secondary": "#faf0d9",
    "rating": 88,
    "arena": "나루터 계단 마을 체육관",
    "logo": "lanternend",
    "league": "north",
    "roster": [
      {
        "name": "관주원",
        "number": 34,
        "rating": 96
      },
      {
        "name": "솔시우",
        "number": 35,
        "rating": 93
      },
      {
        "name": "반리오",
        "number": 36,
        "rating": 90
      },
      {
        "name": "강민준",
        "number": 37,
        "rating": 87
      },
      {
        "name": "윤지호",
        "number": 38,
        "rating": 84
      }
    ]
  },
  {
    "id": "juniper",
    "city": "노간주 오솔길",
    "name": "기우개",
    "short": "노간",
    "color": "#b18658",
    "secondary": "#d38e5e",
    "rating": 89,
    "arena": "노간주 오솔길 마을 체육관",
    "logo": "juniper",
    "league": "north",
    "roster": [
      {
        "name": "강시우",
        "number": 37,
        "rating": 95
      },
      {
        "name": "윤리오",
        "number": 38,
        "rating": 92
      },
      {
        "name": "임민준",
        "number": 39,
        "rating": 89
      },
      {
        "name": "문지호",
        "number": 40,
        "rating": 86
      },
      {
        "name": "구서준",
        "number": 41,
        "rating": 83
      }
    ]
  },
  {
    "id": "ferrysteps",
    "city": "유리마당",
    "name": "등불",
    "short": "유리",
    "color": "#775099",
    "secondary": "#91b4d6",
    "rating": 90,
    "arena": "유리마당 마을 체육관",
    "logo": "ferrysteps",
    "league": "north",
    "roster": [
      {
        "name": "문리오",
        "number": 40,
        "rating": 94
      },
      {
        "name": "구민준",
        "number": 41,
        "rating": 91
      },
      {
        "name": "류지호",
        "number": 42,
        "rating": 88
      },
      {
        "name": "안서준",
        "number": 43,
        "rating": 85
      },
      {
        "name": "풍서연",
        "number": 44,
        "rating": 82
      }
    ]
  }
];

export const MODES: { id: Mode; label: string; title: string; subtitle: string; image: string; kicker: string; hero: [string, string] }[] = [
  { id: 'play', label: '빠른 경기', title: '불을 켜고, 경기 시작.', subtitle: '원하는 팀, 원하는 규칙. 순수한 농구의 즐거움.', image: 'eli', kicker: '오늘의 주인공은 바로 당신', hero: ['불을 켜고,', '경기 시작.'] },
  { id: 'career', label: '스트리트 이야기', title: '당신의 이름을 새기세요.', subtitle: '골목 코트에서 더 큰 무대로 나아가세요.', image: 'eli', kicker: '모든 전설은 이곳에서 시작된다', hero: ['우리 동네.', '나의 전설.'] },
  { id: 'team', label: '선수 명부', title: '나만의 팀을 만드세요.', subtitle: '최고의 선수를 모아 나만의 조합을 완성하세요.', image: 'theo', kicker: '최고의 조합을 완성하세요', hero: ['꿈의 라인업.', '실전의 즐거움.'] },
  { id: 'season', label: '동네 리그', title: '리그를 지배하세요.', subtitle: '하나의 팀, 여섯 경기, 우승을 향한 도전.', image: 'niko', kicker: '새로운 왕조를 세울 시간', hero: ['하나의 팀.', '모든 영광.'] },
  { id: 'w', label: '열린 코트', title: '새로운 도전이 기다립니다.', subtitle: '북부 리그의 강자들과 실력을 겨뤄 보세요.', image: 'mara', kicker: '다음 장의 주인공은 당신', hero: ['모두의 경기.', '나의 순간.'] },
];

export interface Settings { sound: boolean; volume: number; camera: Camera; quality: 'high' | 'balanced'; shotAssist: boolean; }
export interface Career { name: string; number: number; archetype: 'Playmaker' | 'Sharpshooter' | 'Slasher'; xp: number; games: number; wins: number; points: number; best: number; }
export interface SeasonGame { opponent: string; homeScore?: number; awayScore?: number; won?: boolean; }
export interface SaveData {
  version: 1; credits: number; settings: Settings; career: Career; owned: string[]; captain: string;
  season: { teamId: string; games: SeasonGame[]; championships: number };
  records: { games: number; wins: number; points: number; bestStreak: number; streak: number };
}
export const CARD_PLAYERS = [
  { id: 'eli', name: '강민준', position: '스몰 / 파워 포워드', rating: 96, teamId: 'copper', color: '#9a6530', cost: 0 },
  { id: 'niko', name: '윤지호', position: '스몰 / 파워 포워드', rating: 96, teamId: 'bluehaven', color: '#3d5076', cost: 0 },
  { id: 'theo', name: '임서준', position: '포인트 / 슈팅 가드', rating: 95, teamId: 'millsteps', color: '#45659a', cost: 750 },
  { id: 'mara', name: '구하윤', position: '파워 포워드 / 센터', rating: 99, teamId: 'northloom', color: '#935568', cost: 1250 },
];
export const newSchedule = (teamId: string): SeasonGame[] => TEAMS.filter(t => t.league === 'south' && t.id !== teamId).slice(0, 6).map(t => ({ opponent: t.id }));
const defaults = (): SaveData => ({
  version: 1, credits: 1000,
  settings: { sound: true, volume: 0.45, camera: 'broadcast', quality: 'high', shotAssist: true },
  career: { name: '풍아리', number: 11, archetype: 'Playmaker', xp: 0, games: 0, wins: 0, points: 0, best: 0 },
  owned: ['eli', 'niko'], captain: 'eli',
  season: { teamId: 'copper', games: newSchedule('copper'), championships: 0 },
  records: { games: 0, wins: 0, points: 0, bestStreak: 0, streak: 0 },
});
export function readSave(): SaveData {
  const initial = defaults();
  try {
    const raw = localStorage.getItem('hoop-almanac-save');
    if (!raw) return initial;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1) return initial;
    const result: SaveData = { ...initial };
    const count = (value: unknown, fallback = 0) => typeof value === 'number' && Number.isFinite(value) ? Math.min(1e9, Math.max(0, Math.floor(value))) : fallback;
    result.credits = count(data.credits, initial.credits);
    result.owned = [...new Set([...initial.owned, ...(Array.isArray(data.owned) ? data.owned.filter((id: unknown) => CARD_PLAYERS.some(card => card.id === id)) : [])])];
    result.captain = result.owned.includes(data.captain) ? data.captain : initial.captain;
    const settings = data.settings || {};
    result.settings = {
      sound: typeof settings.sound === 'boolean' ? settings.sound : initial.settings.sound,
      volume: typeof settings.volume === 'number' && Number.isFinite(settings.volume) ? Math.max(0, Math.min(1, settings.volume)) : initial.settings.volume,
      camera: settings.camera === 'courtside' ? 'courtside' : 'broadcast',
      quality: settings.quality === 'balanced' ? 'balanced' : 'high',
      shotAssist: typeof settings.shotAssist === 'boolean' ? settings.shotAssist : true,
    };
    const career = data.career || {};
    result.career = {
      name: typeof career.name === 'string' && career.name.trim().length >= 2 ? career.name.trim().slice(0, 20) : initial.career.name,
      number: Math.min(99, count(career.number, initial.career.number)),
      archetype: career.archetype === 'Sharpshooter' || career.archetype === 'Slasher' ? career.archetype : 'Playmaker',
      xp: count(career.xp), games: count(career.games), wins: Math.min(count(career.wins), count(career.games)), points: count(career.points), best: count(career.best),
    };
    result.records = { games: count(data.records?.games), wins: Math.min(count(data.records?.wins), count(data.records?.games)), points: count(data.records?.points), bestStreak: count(data.records?.bestStreak), streak: count(data.records?.streak) };
    const season = data.season;
    if (season && TEAMS.some(t => t.id === season.teamId && t.league === 'south') && Array.isArray(season.games) && season.games.length === 6 && season.games.every((game: SeasonGame) => game && TEAMS.some(t => t.id === game.opponent && t.id !== season.teamId && t.league === 'south'))) {
      let pending = false;
      const games = season.games.map((game: SeasonGame) => {
        if (pending || typeof game.won !== 'boolean' || !Number.isFinite(game.homeScore) || !Number.isFinite(game.awayScore) || game.homeScore === game.awayScore) { pending = true; return { opponent: game.opponent }; }
        const homeScore = count(game.homeScore), awayScore = count(game.awayScore);
        return { opponent: game.opponent, homeScore, awayScore, won: homeScore > awayScore };
      });
      result.season = { teamId: season.teamId, games, championships: count(season.championships) };
    }
    return result;
  } catch { return initial; }
}
export function persistSave(data: SaveData): boolean {
  try { localStorage.setItem('hoop-almanac-save', JSON.stringify(data)); return true; } catch { return false; }
}
export const teamById = (id: string) => TEAMS.find(t => t.id === id) ?? TEAMS[0];
export const formatClock = (seconds: number) => `${Math.floor(Math.max(0, seconds) / 60)}:${String(Math.floor(Math.max(0, seconds) % 60)).padStart(2, '0')}`;
