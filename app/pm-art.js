// 민소민 PM 장면 그림 (tools/crop_pm.py 로 사용자 제공 원본에서 잘라 만듦)
export const PM_POSES = ['face', 'brief', 'weekly', 'waiting', 'alert', 'ideas'];

export function pmArt(pose) {
  return `assets/pm/${pose}.jpg`;
}
