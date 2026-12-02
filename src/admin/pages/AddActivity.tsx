import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Check, Upload, X } from 'lucide-react'
import { useActivities } from '../../context/ActivityContext'
import type { Activity } from '../../services/activityService'

const emptyActivity: Activity = { id: 0, title: '', category: '', date: '', location: '', images: [], description: '' }

export function AddActivity() {
  const { activities, saveActivity, deleteActivity } = useActivities()
  const [form, setForm] = useState<Activity>(emptyActivity)
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)

  const addImages = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files || [])
    event.currentTarget.value = ''
    if (form.images.length + files.length > 3) { setFeedback('An activity can have up to 3 images.'); return }
    if (files.some(file => !file.type.startsWith('image/') || file.size >= 10 * 1024 * 1024)) { setFeedback('Choose image files smaller than 10 MB each.'); return }
    try {
      const encoded = await Promise.all(files.map(file => new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error('Could not read image'))
        reader.readAsDataURL(file)
      })))
      setForm(current => ({ ...current, images: [...current.images, ...encoded] }))
      setFeedback('')
    } catch {
      setFeedback('Could not read one of the images.')
    }
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!form.images.length) { setFeedback('Add at least one image.'); return }
    setSaving(true)
    try {
      await saveActivity({ ...form, id: form.id || Date.now() })
      setFeedback('Activity saved.')
      setForm(emptyActivity)
    } catch {
      setFeedback('Could not save this activity. Your browser may be out of storage space.')
    } finally {
      setSaving(false)
    }
  }

  const removeActivity = async (id: number) => {
    const activity = activities.find(item => item.id === id)
    if (!activity || !window.confirm(`Delete “${activity.title}”? This cannot be undone.`)) return
    try {
      await deleteActivity(id)
      setFeedback('Activity deleted.')
    } catch {
      setFeedback('Could not delete this activity.')
    }
  }

  return <section className="admin-activities" aria-labelledby="admin-activities-title">
    <div className="admin-page-heading"><div className="eyebrow"><span/> ACTIVITY CONTENT</div><h1 id="admin-activities-title">Add an Activity</h1><p>Publish and manage activity stories shown on the public website.</p></div>
    {feedback && <p className="admin-feedback" role="status">{feedback}</p>}
    <form className="stack-form admin-activity-form" onSubmit={submit}>
      <div className="form-grid">
        <label>Title<input required value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))}/></label>
        <label>Category<input required value={form.category} onChange={event => setForm(current => ({ ...current, category: event.target.value }))}/></label>
        <label>Date<input value={form.date} onChange={event => setForm(current => ({ ...current, date: event.target.value }))}/></label>
        <label>Location<input value={form.location} onChange={event => setForm(current => ({ ...current, location: event.target.value }))}/></label>
      </div>
      <label>Description<textarea required rows={4} value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))}/></label>
      <label className="activity-image-upload"><Upload size={18}/> Add images (up to 3)<input type="file" accept="image/*" multiple onChange={event => void addImages(event)}/><small>{form.images.length}/3 images</small></label>
      {form.images.length > 0 && <div className="admin-image-list">{form.images.map((image, index) => <div key={`${index}-${image.slice(-16)}`}><img src={image} alt={`Activity image ${index + 1}`}/><button type="button" className="icon-button" aria-label={`Remove image ${index + 1}`} onClick={() => setForm(current => ({ ...current, images: current.images.filter((_, currentIndex) => currentIndex !== index) }))}><X size={16}/></button></div>)}</div>}
      <div className="application-buttons"><button className="button button-dark" disabled={saving}><Check size={15}/>{saving ? 'Saving…' : form.id ? 'Save changes' : 'Publish activity'}</button>{form.id !== 0 && <button type="button" className="button button-outline" onClick={() => setForm(emptyActivity)}>Cancel edit</button>}</div>
    </form>
    <div className="admin-activity-list">{activities.map(activity => <article className="admin-activity-item" key={activity.id}><img src={activity.images[0]} alt=""/><div><h2>{activity.title}</h2><p>{activity.category} · {activity.images.length} image{activity.images.length === 1 ? '' : 's'}</p></div><button className="text-link" type="button" onClick={() => { setForm(activity); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Edit</button><button className="text-link admin-delete" type="button" onClick={() => void removeActivity(activity.id)}>Delete</button></article>)}</div>
  </section>
}
