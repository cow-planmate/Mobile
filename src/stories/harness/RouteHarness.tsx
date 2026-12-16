import React, { useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { installMockApi } from './mockApi';

const Stack = createNativeStackNavigator();

/**
 * 경로(route)와 서버 응답에 기대는 화면을 그대로 띄우는 틀.
 * 스토리북 위쪽에 이미 NavigationContainer가 있어 스택 하나만 둔다.
 */
export default function RouteHarness({
  name,
  component,
  params,
}: {
  name: string;
  component: React.ComponentType<any>;
  params?: object;
}) {
  // 첫 그림 전에 가짜 서버를 켜야 화면의 첫 요청이 예시 응답을 받는다.
  useState(() => {
    installMockApi();
    return true;
  });

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name={name} component={component} initialParams={params} />
    </Stack.Navigator>
  );
}
