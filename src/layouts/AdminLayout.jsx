import { Outlet } from 'react-router-dom'
import StaffShell from '../components/layout/StaffShell.jsx'
import { Roles } from '../lib/roles.js'

function AdminLayout() {
  return (
    <StaffShell role={Roles.ADMIN}>
      <Outlet />
    </StaffShell>
  )
}

export default AdminLayout
