import { useColorScheme } from 'react-native';

const light = {
  dark: false,
  bg: '#F7F5F2',
  card: '#FFFFFF',
  ink: '#2B2A33',
  sub: '#77737F',
  empty: '#F1EFEC',
  sunday: '#D9534A',
  saturday: '#4274D6',
  danger: '#CF4339',
};

const dark: typeof light = {
  dark: true,
  bg: '#17161B',
  card: '#222128',
  ink: '#F2F0F5',
  sub: '#A29EAB',
  empty: '#312F39',
  sunday: '#FF8A80',
  saturday: '#8AB0FF',
  danger: '#FF8A80',
};

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);
