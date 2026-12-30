import { CommonActions } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../../../navigation/types';

type EditorNavigation = NativeStackNavigationProp<
  AppStackParamList,
  'ItineraryEditor'
>;

/**
 * 편집을 마치고 일정 보기를 연다. 편집 화면과 그 아래 있던 같은 일정의 보기 화면은 치운다.
 *
 * 그냥 위에 쌓으면 뒤로 갈 때 이미 끝낸 편집 화면이 다시 나오고, 편집할 때마다 화면이 늘어난다.
 */
export function openViewAfterEdit(
  navigation: EditorNavigation,
  editorKey: string,
  params: AppStackParamList['ItineraryView'],
) {
  navigation.dispatch(state => {
    const editorIndex = state.routes.findIndex(r => r.key === editorKey);
    const routes = state.routes.slice(
      0,
      editorIndex === -1 ? state.routes.length : editorIndex,
    );
    const below = routes[routes.length - 1];
    const belowPlanId = (below?.params as { planId?: string } | undefined)
      ?.planId;
    if (below?.name === 'ItineraryView' && belowPlanId === params.planId) {
      routes.pop();
    }
    return CommonActions.reset({
      ...state,
      routes: [...routes, { name: 'ItineraryView', params }],
      index: routes.length,
    } as Parameters<typeof CommonActions.reset>[0]);
  });
}
