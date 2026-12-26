import React from 'react';
import renderer, { act } from 'react-test-renderer';
import OAuthAdditionalInfoScreen from '../OAuthAdditionalInfoScreen';

const mockViewProps: { current: any } = { current: null };
jest.mock('../OAuthAdditionalInfoScreen.view', () => ({
  OAuthAdditionalInfoScreenView: (props: unknown) => {
    mockViewProps.current = props;
    return null;
  },
}));

const mockOauthComplete = jest.fn(() => Promise.resolve());
jest.mock('../../../../store/useAuthStore', () => ({
  useAuthStore: (selector: any) => selector({ oauthComplete: mockOauthComplete }),
}));

it('개인정보 수집에 동의해야 Google 가입을 마칠 수 있다', async () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <OAuthAdditionalInfoScreen
        route={
          {
            params: { signupId: 's1', needEmail: false, provider: 'google' },
          } as any
        }
        navigation={{ goBack: jest.fn() }}
      />,
    );
  });
  act(() => mockViewProps.current.onChange('birthdate', '1998-04-12'));
  act(() => mockViewProps.current.onChange('gender', 'female'));
  expect(mockViewProps.current.isCompleteEnabled).toBe(false);

  await act(async () => mockViewProps.current.onComplete());
  expect(mockOauthComplete).not.toHaveBeenCalled();
  expect(mockViewProps.current.errors.agreement).toBe(
    '개인정보 수집·이용에 동의해 주세요.',
  );

  act(() => mockViewProps.current.onChangeAgreement(true));
  expect(mockViewProps.current.errors.agreement).toBeUndefined();
  expect(mockViewProps.current.isCompleteEnabled).toBe(true);
  await act(async () => mockViewProps.current.onComplete());
  expect(mockOauthComplete).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});
