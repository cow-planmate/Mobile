import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { TextInput } from 'react-native';
import UpdatePasswordModal from '../UpdatePasswordModal';
import UpdateThemeModal from '../UpdateThemeModal';
import UpdateValueModal from '../UpdateValueModal';
import PlanInfoModal from '../../../itinerary/components/PlanInfoModal';
import ThemeSelector from '../../../../components/common/ThemeSelector';

const mockShowAlert = jest.fn();
jest.mock('../../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));
const mockQueryClient = { getQueryData: () => ({ preferredThemes: [] }) };
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => mockQueryClient,
}));
jest.mock('../../../../components/common/ThemeSelector', () => ({
  __esModule: true,
  default: () => null,
  CATEGORY_MAP: {
    ATTRACTION: { id: 0 },
    ACCOMMODATION: { id: 1 },
    RESTAURANT: { id: 2 },
  },
}));

describe('profile editing modals', () => {
  it('비밀번호 불일치 시 저장을 막고 저장 실패 시 입력을 유지한다', async () => {
    const onConfirm = jest.fn().mockRejectedValue(new Error('network'));
    const onClose = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <UpdatePasswordModal visible onConfirm={onConfirm} onClose={onClose} />,
      );
    });
    const fields = tree!.root.findAllByType(TextInput);
    act(() => {
      fields[0].props.onChangeText('OldPass1!');
      fields[1].props.onChangeText('NewPass2!');
      fields[2].props.onChangeText('different');
    });
    expect(
      tree!.root.findByProps({ accessibilityLabel: '비밀번호 변경 완료' }).props
        .disabled,
    ).toBe(true);
    act(() => fields[2].props.onChangeText('NewPass2!'));
    expect(
      tree!.root.findByProps({ accessibilityLabel: '비밀번호 변경 완료' }).props
        .disabled,
    ).toBe(false);
    await act(async () => {
      await tree!.root
        .findByProps({ accessibilityLabel: '비밀번호 변경 완료' })
        .props.onPress();
    });
    expect(onConfirm).toHaveBeenCalledWith('OldPass1!', 'NewPass2!');
    expect(onClose).not.toHaveBeenCalled();
    expect(tree!.root.findAllByType(TextInput)[1].props.value).toBe(
      'NewPass2!',
    );
    act(() => tree!.unmount());
  });

  it('비밀번호 칸은 키보드의 다음 키로 이어지고 마지막 칸에서 끝난다', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <UpdatePasswordModal visible onConfirm={jest.fn()} onClose={jest.fn()} />,
      );
    });
    const fields = tree!.root.findAllByType(TextInput);
    expect(fields.map(field => field.props.returnKeyType)).toEqual([
      'next',
      'next',
      'done',
    ]);
    const focus = jest.spyOn(fields[1].instance, 'focus');
    act(() => fields[0].props.onSubmitEditing());
    expect(focus).toHaveBeenCalledTimes(1);
    act(() => tree!.unmount());
  });

  it('새 비밀번호가 지금 것과 같으면 바꾸지 않고 이유를 알린다', () => {
    const onConfirm = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <UpdatePasswordModal
          visible
          onConfirm={onConfirm}
          onClose={jest.fn()}
        />,
      );
    });
    act(() => {
      tree!.root
        .findAllByType(TextInput)
        .forEach(field => field.props.onChangeText('OldPass1!'));
    });
    act(() => {
      tree!.root
        .findByProps({ accessibilityLabel: '비밀번호 변경 완료' })
        .props.onPress();
    });
    expect(onConfirm).not.toHaveBeenCalled();
    expect(mockShowAlert).toHaveBeenCalledWith({
      title: '다른 비밀번호를 입력해 주세요',
      message: '지금 쓰는 비밀번호와 같아요.',
    });
    act(() => tree!.unmount());
  });

  it('제목을 비우면 저장할 수 없다', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <UpdateValueModal
          visible
          title="제목 바꾸기"
          label="일정 제목"
          initialValue="제주"
          confirmLabel="제목 저장"
          onClose={jest.fn()}
          onConfirm={jest.fn()}
        />,
      );
    });
    const save = () =>
      tree!.root.findByProps({ accessibilityLabel: '제목 저장' }).props;
    expect(save().disabled).toBe(false);
    act(() => tree!.root.findByType(TextInput).props.onChangeText('  '));
    expect(save().disabled).toBe(true);
    act(() => tree!.unmount());
  });

  it('키보드의 완료 키로도 제목을 저장하고, 비어 있으면 저장하지 않는다', () => {
    const onClose = jest.fn();
    const onConfirm = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <UpdateValueModal
          visible
          title="제목 바꾸기"
          label="일정 제목"
          initialValue="제주"
          onClose={onClose}
          onConfirm={onConfirm}
        />,
      );
    });
    const field = () => tree!.root.findByType(TextInput).props;
    act(() => field().onChangeText('  '));
    act(() => field().onSubmitEditing());
    expect(onConfirm).not.toHaveBeenCalled();

    act(() => field().onChangeText('부산'));
    act(() => field().onSubmitEditing());
    expect(onConfirm).toHaveBeenCalledWith('부산');
    expect(onClose).toHaveBeenCalledTimes(1);
    act(() => tree!.unmount());
  });

  it('선호 테마를 열면 누른 갈래만 바로 고른다', async () => {
    const onClose = jest.fn();
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <UpdateThemeModal
          visible
          initialCategory="숙소"
          onClose={onClose}
          onConfirm={jest.fn()}
        />,
      );
    });
    const selector = tree!.root.findByType(ThemeSelector);
    expect(selector.props.visible).toBe(true);
    expect(selector.props.singleCategoryId).toBe(1);
    act(() => selector.props.onClose());
    expect(onClose).toHaveBeenCalledTimes(1);
    act(() => tree!.unmount());
  });

  it('일정 정보에서 이름과 기간 편집을 실행한다', () => {
    const onEditName = jest.fn();
    const onEditPeriod = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <PlanInfoModal
          visible
          onClose={jest.fn()}
          planName="제주 여행"
          destination="제주"
          adultCount={2}
          childCount={0}
          onEditName={onEditName}
          onEditPeriod={onEditPeriod}
        />,
      );
    });
    act(() => {
      tree!.root
        .findByProps({ accessibilityLabel: '일정 이름 수정' })
        .props.onPress();
      tree!.root
        .findByProps({ accessibilityLabel: '기간 수정' })
        .props.onPress();
    });
    expect(onEditName).toHaveBeenCalledTimes(1);
    expect(onEditPeriod).toHaveBeenCalledTimes(1);
    act(() => tree!.unmount());
  });
});
