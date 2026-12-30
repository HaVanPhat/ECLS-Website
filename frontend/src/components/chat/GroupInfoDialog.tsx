import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type SubmitEvent } from 'react'
import {
  addGroupMembers,
  deleteChatGroup,
  getGroupMembers,
  leaveChatGroup,
  removeGroupMember,
  renameChatGroup,
} from '../../api.ts'
import type { Conversation } from '../../types.ts'
import Avatar from '../Avatar.tsx'
import FormField from '../FormField.tsx'
import ChatDialog from './ChatDialog.tsx'
import ConfirmButton from './ConfirmButton.tsx'
import StaffPicker from './StaffPicker.tsx'
import { toggleId } from './toggleId.ts'

type GroupInfoDialogProps = {
  group: Conversation
  userId: number
  onClose: () => void
}

// Danh sách thành viên ai trong nhóm cũng xem được. Các nút quản lý chỉ hiện với người tạo nhóm.
export default function GroupInfoDialog({ group, userId, onClose }: GroupInfoDialogProps) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(group.name)
  // null là chưa mở phần mời thêm người.
  const [invitedIds, setInvitedIds] = useState<number[] | null>(null)
  const membersQuery = useQuery({
    queryKey: ['chat', userId, 'members', group.id],
    queryFn: () => getGroupMembers(group.id),
  })

  // Mọi nút trong cửa sổ đều gọi API rồi tải lại dữ liệu chat, chỉ khác lời gọi nào.
  // Rời hoặc xóa nhóm xong thì nhóm biến mất khỏi danh sách, trang chat tự đóng cửa sổ này.
  const action = useMutation({
    mutationFn: (callApi: () => Promise<null>) => callApi(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['chat'] }),
  })

  function handleRename(event: SubmitEvent) {
    event.preventDefault()
    action.mutate(() => renameChatGroup(group.id, name))
  }

  function handleInvite(userIds: number[]) {
    action.mutate(() => addGroupMembers(group.id, userIds), { onSuccess: () => setInvitedIds(null) })
  }

  const members = membersQuery.data ?? []

  return (
    <ChatDialog title={group.name} onClose={onClose}>
      <div className="space-y-4">
        {group.isGroupCreator && (
          <form onSubmit={handleRename} className="flex items-end gap-2">
            <div className="flex-1">
              <FormField
                label="Tên nhóm"
                name="groupName"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
                autoComplete="off"
              />
            </div>
            <button
              type="submit"
              disabled={action.isPending || name.trim() === '' || name.trim() === group.name}
              className="btn-secondary px-4 py-2"
            >
              Đổi tên
            </button>
          </form>
        )}

        <div>
          <h3 className="mb-1 font-medium">Thành viên{membersQuery.data && ` (${members.length})`}</h3>
          {membersQuery.isPending && <p>Đang tải...</p>}
          {membersQuery.isError && (
            <p role="alert" className="text-red-700">
              {membersQuery.error.message}
            </p>
          )}
          <ul className="max-h-64 overflow-y-auto">
            {members.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center gap-3 py-1.5">
                <Avatar avatarUrl={member.avatarUrl} fullName={member.fullName} size={36} />
                <span className="min-w-0 flex-1 wrap-anywhere">
                  {member.fullName}
                  {member.id === userId && ' (bạn)'}
                  {member.isCreator && <span className="block text-sm text-gray-600">Người tạo nhóm</span>}
                </span>
                {group.isGroupCreator && !member.isCreator && (
                  <ConfirmButton
                    label="Xóa"
                    ariaLabel={`Xóa ${member.fullName} khỏi nhóm`}
                    confirmLabel="Xác nhận xóa"
                    disabled={action.isPending}
                    onConfirm={() => action.mutate(() => removeGroupMember(group.id, member.id))}
                  />
                )}
              </li>
            ))}
          </ul>
        </div>

        {group.isGroupCreator &&
          membersQuery.data &&
          (invitedIds ? (
            <div>
              <h3 className="mb-1 font-medium">Mời thêm (đã chọn {invitedIds.length})</h3>
              <StaffPicker
                selectedIds={invitedIds}
                hiddenIds={members.map((member) => member.id)}
                disabled={action.isPending}
                onPick={(contact) => setInvitedIds(toggleId(invitedIds, contact.id))}
              />
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={action.isPending || invitedIds.length === 0}
                  onClick={() => handleInvite(invitedIds)}
                  className="btn-primary px-4 py-2"
                >
                  Mời vào nhóm
                </button>
                <button type="button" onClick={() => setInvitedIds(null)} className="btn-secondary px-4 py-2">
                  Thôi
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setInvitedIds([])} className="btn-secondary px-4 py-2">
              Mời thêm người
            </button>
          ))}

        {action.isError && (
          <p role="alert" className="text-red-700">
            {action.error.message}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-gray-200 pt-4">
          {group.isGroupCreator ? (
            <ConfirmButton
              label="Xóa nhóm"
              question="Nhóm và mọi tin nhắn sẽ mất với tất cả thành viên."
              confirmLabel="Xác nhận xóa nhóm"
              disabled={action.isPending}
              onConfirm={() => action.mutate(() => deleteChatGroup(group.id))}
            />
          ) : (
            <ConfirmButton
              label="Rời nhóm"
              question="Rời rồi thì không xem được tin trong nhóm nữa."
              confirmLabel="Xác nhận rời nhóm"
              disabled={action.isPending}
              onConfirm={() => action.mutate(() => leaveChatGroup(group.id))}
            />
          )}
        </div>
      </div>
    </ChatDialog>
  )
}
