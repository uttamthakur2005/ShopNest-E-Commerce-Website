import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  CreditCard,
  MapPin,
  PackageCheck,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
  UserRound
} from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { EmptyState, Loading, Notice, PageIntro, Price } from '../components/common'

const sections = [
  { id: 'profile', label: 'Profile details', icon: UserRound },
  { id: 'orders', label: 'My orders', icon: PackageCheck },
  { id: 'transactions', label: 'Transaction history', icon: ReceiptText },
  { id: 'addresses', label: 'Saved addresses', icon: MapPin }
]

const blankAddress = (user = {}) => ({
  label: 'Home',
  recipientName: user.name || '',
  phone: user.phone || '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: false
})

const addressFields = [
  { name: 'recipientName', label: 'Recipient name', autoComplete: 'name' },
  { name: 'phone', label: 'Phone number', autoComplete: 'tel', type: 'tel' },
  { name: 'address', label: 'Street address', autoComplete: 'street-address', wide: true },
  { name: 'city', label: 'City', autoComplete: 'address-level2' },
  { name: 'state', label: 'State', autoComplete: 'address-level1' },
  { name: 'postalCode', label: 'Postal code', autoComplete: 'postal-code' },
  { name: 'country', label: 'Country', autoComplete: 'country-name' }
]

const formatDate = (date) => new Date(date).toLocaleDateString('en-IN', { dateStyle: 'medium' })

export default function AccountPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeSection = sections.some(({ id }) => id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'profile'
  const { user, updateUser } = useAuth()
  const { showToast } = useToast()
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' })
  const [addresses, setAddresses] = useState(user?.savedAddresses || [])
  const [orders, setOrders] = useState([])
  const [transactions, setTransactions] = useState([])
  const [profileLoading, setProfileLoading] = useState(true)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [historyError, setHistoryError] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingAddress, setSavingAddress] = useState(false)
  const [addressFormOpen, setAddressFormOpen] = useState(false)
  const [editingAddressId, setEditingAddressId] = useState('')
  const [addressForm, setAddressForm] = useState(() => blankAddress(user))

  useEffect(() => {
    let active = true
    api.get('/users/me')
      .then(({ data }) => {
        if (!active) return
        setProfile({ name: data.user.name, phone: data.user.phone || '' })
        setAddresses(data.user.savedAddresses || [])
        updateUser(data.user)
      })
      .catch((requestError) => {
        if (active) setProfileError(requestError.response?.data?.message || 'Your account details could not be loaded.')
      })
      .finally(() => {
        if (active) setProfileLoading(false)
      })

    return () => { active = false }
  }, [updateUser])

  useEffect(() => {
    if (activeSection !== 'orders' && activeSection !== 'transactions') return undefined

    let active = true
    setHistoryLoading(true)
    setHistoryError('')
    const request = activeSection === 'orders'
      ? api.get('/orders/myOrders')
      : api.get('/payment/myPayments')

    request
      .then(({ data }) => {
        if (!active) return
        if (activeSection === 'orders') setOrders(data.orders || [])
        else setTransactions(data.transactions || [])
      })
      .catch((requestError) => {
        if (active) setHistoryError(requestError.response?.data?.message || 'This account history could not be loaded.')
      })
      .finally(() => {
        if (active) setHistoryLoading(false)
      })

    return () => { active = false }
  }, [activeSection])

  const selectSection = (section) => {
    setSearchParams(section === 'profile' ? {} : { tab: section })
  }

  const saveProfile = async (event) => {
    event.preventDefault()
    setSavingProfile(true)
    setProfileError('')
    try {
      const { data } = await api.patch('/users/me', profile)
      setProfile({ name: data.user.name, phone: data.user.phone || '' })
      updateUser(data.user)
      showToast('Your profile has been updated.')
    } catch (requestError) {
      setProfileError(requestError.response?.data?.message || 'Your profile could not be updated.')
    } finally {
      setSavingProfile(false)
    }
  }

  const openNewAddressForm = () => {
    setEditingAddressId('')
    setAddressForm(blankAddress({ ...user, ...profile }))
    setAddressFormOpen(true)
  }

  const editAddress = (address) => {
    setEditingAddressId(address._id)
    setAddressForm({
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone,
      address: address.address,
      city: address.city,
      state: address.state || '',
      postalCode: address.postalCode,
      country: address.country,
      isDefault: address.isDefault
    })
    setAddressFormOpen(true)
  }

  const saveAddress = async (event) => {
    event.preventDefault()
    setSavingAddress(true)
    setProfileError('')
    try {
      const { data } = editingAddressId
        ? await api.put(`/users/me/addresses/${editingAddressId}`, addressForm)
        : await api.post('/users/me/addresses', addressForm)
      setAddresses(data.user.savedAddresses || [])
      updateUser(data.user)
      setAddressFormOpen(false)
      showToast(editingAddressId ? 'Your address has been updated.' : 'Address saved successfully.')
    } catch (requestError) {
      setProfileError(requestError.response?.data?.message || 'This address could not be saved.')
    } finally {
      setSavingAddress(false)
    }
  }

  const setDefaultAddress = async (address) => {
    setProfileError('')
    try {
      const { data } = await api.put(`/users/me/addresses/${address._id}`, {
        ...address,
        isDefault: true
      })
      setAddresses(data.user.savedAddresses || [])
      updateUser(data.user)
      showToast('Default delivery address updated.')
    } catch (requestError) {
      setProfileError(requestError.response?.data?.message || 'Could not update the default address.')
    }
  }

  const deleteAddress = async (addressId) => {
    setProfileError('')
    try {
      const { data } = await api.delete(`/users/me/addresses/${addressId}`)
      setAddresses(data.user.savedAddresses || [])
      updateUser(data.user)
      showToast('Saved address removed.')
    } catch (requestError) {
      setProfileError(requestError.response?.data?.message || 'This address could not be deleted.')
    }
  }

  if (profileLoading) return <section className="page-container"><Loading label="Opening your account…" /></section>

  const currentLabel = sections.find(({ id }) => id === activeSection)?.label || 'Profile details'

  return (
    <section className="page-container py-10 sm:py-14">
      <PageIntro
        label="Your ShopNest"
        title={`Hello, ${profile.name || user?.name || 'there'}.`}
        description="Your profile, orders, payments, and delivery details — all together."
      />
      {profileError && <div className="mb-6"><Notice>{profileError}</Notice></div>}
      <div className="grid items-start gap-6 lg:grid-cols-[290px_minmax(0,1fr)]">
        <aside className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-4 border-b border-line pb-5">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-lime/60 text-forest">
              <UserRound size={27} />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-extrabold">{profile.name || user?.name}</p>
              <p className="truncate text-sm font-semibold text-muted">{user?.email}</p>
            </div>
          </div>
          <nav aria-label="Account sections" className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-1">
            {sections.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => selectSection(id)}
                aria-current={activeSection === id ? 'page' : undefined}
                className={`flex min-h-12 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-extrabold transition sm:text-base ${activeSection === id ? 'bg-forest text-white' : 'text-muted hover:bg-paper hover:text-ink'}`}
              >
                <Icon size={19} /> <span>{label}</span>
              </button>
            ))}
          </nav>
          <div className="mt-5 rounded-2xl bg-paper p-4">
            <div className="flex items-center gap-2 text-sm font-extrabold">
              {user?.verified ? <BadgeCheck size={18} className="text-forest" /> : <UserRound size={18} className="text-clay" />}
              {user?.verified ? 'Verified account' : 'Email not verified'}
            </div>
            <p className="mt-2 text-sm leading-6 text-muted">Your account information and order history are private to you.</p>
          </div>
        </aside>

        <div className="min-w-0 rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-8">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
            <div>
              <p className="eyebrow">My account</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{currentLabel}</h2>
            </div>
            {activeSection === 'orders' && <Link to="/orders" className="button-outline">Full order details <ArrowUpRight size={17} /></Link>}
            {activeSection === 'addresses' && !addressFormOpen && (
              <button type="button" onClick={openNewAddressForm} disabled={addresses.length >= 10} className="button-dark px-4 py-2.5 text-sm disabled:opacity-50">
                <Plus size={17} /> Add address
              </button>
            )}
          </div>

          {activeSection === 'profile' && (
            <form onSubmit={saveProfile} className="max-w-2xl">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="field-label">Full name
                  <input required minLength={2} maxLength={100} value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} autoComplete="name" />
                </label>
                <label className="field-label">Phone number
                  <input type="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} autoComplete="tel" placeholder="Add a contact number" />
                </label>
                <label className="field-label sm:col-span-2">Email address
                  <input value={user?.email || ''} readOnly aria-describedby="email-note" className="cursor-not-allowed bg-paper text-muted" />
                  <span id="email-note" className="text-xs font-semibold text-muted">Email changes are disabled to keep your verified sign-in secure.</span>
                </label>
              </div>
              <button type="submit" disabled={savingProfile} className="button-dark mt-6">
                <Check size={18} /> {savingProfile ? 'Saving profile…' : 'Save profile'}
              </button>
            </form>
          )}

          {activeSection === 'orders' && (
            historyLoading ? <Loading label="Loading your orders…" /> : historyError ? <Notice>{historyError}</Notice> : orders.length === 0 ? (
              <EmptyState title="No orders yet" description="Your next favourite find is waiting in the shop." action={<Link to="/shop" className="button-dark mt-5">Explore the shop</Link>} />
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <article key={order._id} className="rounded-2xl border border-line p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-lg font-extrabold">Order #{order._id.slice(-8)}</p>
                        <p className="mt-1 text-sm font-semibold text-muted">{formatDate(order.createdAt)} · {order.orderItems.length} {order.orderItems.length === 1 ? 'item' : 'items'}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className={`status-pill ${order.paymentStatus === 'paid' || order.paymentStatus === 'refunded' ? 'status-success' : 'status-waiting'}`}>{order.paymentStatus === 'refunded' ? 'Refunded' : order.paymentStatus === 'paid' ? 'Paid' : 'Payment pending'}</span>
                        <span className="status-pill status-neutral">{order.status}</span>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                      <p className="font-semibold text-muted">{order.orderItems.map(({ name }) => name).join(', ')}</p>
                      <p className="font-display text-lg font-extrabold"><Price value={order.totalPrice} /></p>
                    </div>
                  </article>
                ))}
                <Link to="/orders" className="inline-flex items-center gap-2 pt-2 text-sm font-extrabold text-forest">Open order management and payment options <ArrowUpRight size={16} /></Link>
              </div>
            )
          )}

          {activeSection === 'transactions' && (
            historyLoading ? <Loading label="Loading your transactions…" /> : historyError ? <Notice>{historyError}</Notice> : transactions.length === 0 ? (
              <EmptyState title="No transactions yet" description="Completed payments and payment attempts will appear here." />
            ) : (
              <div className="space-y-3">
                {transactions.map((transaction) => {
                  const isRefunded = transaction.status === 'refunded'
                  return (
                  <article key={transaction._id} className="flex flex-col gap-3 rounded-2xl border border-line p-4 sm:flex-row sm:items-center sm:p-5">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#e9eee6] text-forest"><CreditCard size={22} /></div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-base font-extrabold sm:text-lg">{isRefunded ? 'Payment refunded' : transaction.status === 'paid' ? 'Payment successful' : 'Payment initiated'}</p>
                      <p className="mt-1 break-all text-xs font-semibold text-muted sm:text-sm">{isRefunded ? `Refund ID: ${transaction.refundReference}` : `Ref: ${transaction.transactionId}`}</p>
                      {isRefunded && <p className="mt-1 break-all text-xs font-semibold text-muted sm:text-sm">Transaction ID: {transaction.transactionId}</p>}
                      <p className="mt-1 text-sm font-semibold text-muted">
                        {formatDate(transaction.paidAt || transaction.createdAt)}
                        {transaction.order?._id && ` · Order #${transaction.order._id.slice(-8)}`}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <span className={`status-pill ${transaction.status === 'paid' || isRefunded ? 'status-success' : 'status-waiting'}`}>{isRefunded ? 'Refunded' : transaction.status === 'paid' ? 'Successful' : 'Pending'}</span>
                      <Price value={transaction.amount} className="font-display text-lg font-extrabold" />
                    </div>
                  </article>
                  )
                })}
              </div>
            )
          )}

          {activeSection === 'addresses' && (
            <div className="space-y-5">
              {addressFormOpen && (
                <form onSubmit={saveAddress} className="rounded-2xl border border-forest/20 bg-[#f7faf4] p-4 sm:p-6">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <h3 className="font-display text-xl font-extrabold">{editingAddressId ? 'Edit address' : 'Add a delivery address'}</h3>
                    <button type="button" onClick={() => setAddressFormOpen(false)} className="text-sm font-bold text-muted hover:text-ink">Cancel</button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="field-label">Address label
                      <select value={addressForm.label} onChange={(event) => setAddressForm({ ...addressForm, label: event.target.value })}>
                        <option>Home</option><option>Work</option><option>Other</option>
                      </select>
                    </label>
                    {addressFields.map(({ name, label, autoComplete, type, wide }) => (
                      <label key={name} className={`field-label ${wide ? 'sm:col-span-2' : ''}`}>{label}
                        <input
                          required={name !== 'state'}
                          type={type || 'text'}
                          autoComplete={autoComplete}
                          value={addressForm[name]}
                          onChange={(event) => setAddressForm({ ...addressForm, [name]: event.target.value })}
                        />
                      </label>
                    ))}
                    <label className="flex items-center gap-3 text-sm font-bold sm:col-span-2">
                      <input type="checkbox" checked={addressForm.isDefault} onChange={(event) => setAddressForm({ ...addressForm, isDefault: event.target.checked })} className="h-5 w-5 accent-[#285b45]" />
                      Make this my default delivery address
                    </label>
                  </div>
                  <button type="submit" disabled={savingAddress} className="button-dark mt-5">
                    <Check size={18} /> {savingAddress ? 'Saving address…' : editingAddressId ? 'Update address' : 'Save address'}
                  </button>
                </form>
              )}

              {addresses.length === 0 && !addressFormOpen ? (
                <EmptyState title="No saved addresses" description="Save a delivery address for a faster checkout next time." action={<button type="button" onClick={openNewAddressForm} className="button-dark mt-5"><Plus size={17} /> Add your first address</button>} />
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {addresses.map((address) => (
                    <article key={address._id} className="rounded-2xl border border-line p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-lg font-extrabold">{address.label}</h3>
                            {address.isDefault && <span className="status-pill status-success">Default</span>}
                          </div>
                          <p className="mt-3 font-bold">{address.recipientName}</p>
                          <p className="mt-1 text-sm font-semibold text-muted">{address.phone}</p>
                        </div>
                        <MapPin className="shrink-0 text-forest" size={20} />
                      </div>
                      <p className="mt-3 text-sm font-medium leading-6 text-muted">
                        {address.address}, {address.city}{address.state ? `, ${address.state}` : ''}, {address.postalCode}, {address.country}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                        <button type="button" onClick={() => editAddress(address)} className="button-outline min-h-10 px-3 py-2 text-sm"><Pencil size={15} /> Edit</button>
                        {!address.isDefault && <button type="button" onClick={() => setDefaultAddress(address)} className="button-outline min-h-10 px-3 py-2 text-sm">Set default</button>}
                        <button type="button" onClick={() => deleteAddress(address._id)} aria-label={`Delete ${address.label} address`} className="button-outline min-h-10 px-3 py-2 text-sm text-clay hover:border-clay"><Trash2 size={15} /> Remove</button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
