import React, { useState } from 'react'
import { authuser } from '../Context/AuthContext'
import { supabase } from '../lib/supabaseClient'

const Dashboard = () => {
  const { user, signOut } = authuser()
  const [students, setStudents] = useState([])
  const [files, setFiles] = useState([])
  const [studentName, setStudentName] = useState('')
  const [studentEmail, setStudentEmail] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [imageUrl, setImageUrl] = useState('')
  const [status, setStatus] = useState('')

  const loadStudents = async () => {
    setStatus('Loading students...')
    const { data, error } = await supabase.from('students').select('*').limit(10)
    if (error) {
      setStatus(`Students error: ${error.message}`)
      return
    }
    setStudents(data || [])
    setStatus('Students loaded.')
  }

  const createStudent = async () => {
    if (!studentName || !studentEmail) {
      setStatus('Add a name and email first.')
      return
    }

    setStatus('Saving student...')
    const { error } = await supabase.from('students').insert([
      {
        name: studentName,
        email: studentEmail,
        image: imageUrl || null,
      },
    ])

    if (error) {
      setStatus(`Insert error: ${error.message}`)
      return
    }

    setStudentName('')
    setStudentEmail('')
    setImageUrl('')
    setSelectedFile(null)
    setStatus('Student saved.')
    loadStudents()
  }

  const listProfileImages = async () => {
    setStatus('Loading storage...')

    const { data: rootItems, error: rootError } = await supabase.storage
      .from('profile-images')
      .list('', { limit: 100 })

    if (rootError) {
      setStatus(`Storage error: ${rootError.message}`)
      return
    }

    const hasPublicFolder = (rootItems || []).some(
      (item) => item.name === 'public' && !item.metadata
    )

    const { data: publicItems, error: publicError } = hasPublicFolder
      ? await supabase.storage.from('profile-images').list('public', { limit: 100 })
      : { data: [], error: null }

    if (publicError) {
      setStatus(`Storage error: ${publicError.message}`)
      return
    }

    const hasNestedPublic = (publicItems || []).some(
      (item) => item.name === 'public' && !item.metadata
    )

    const { data: nestedItems, error: nestedError } = hasNestedPublic
      ? await supabase.storage.from('profile-images').list('public/public', { limit: 100 })
      : { data: [], error: null }

    if (nestedError) {
      setStatus(`Storage error: ${nestedError.message}`)
      return
    }

    const entries = []

    ;(rootItems || [])
      .filter((item) => item.metadata)
      .forEach((item) => entries.push({ name: item.name, path: item.name }))

    ;(publicItems || [])
      .filter((item) => item.metadata)
      .forEach((item) => entries.push({ name: item.name, path: `public/${item.name}` }))

    ;(nestedItems || [])
      .filter((item) => item.metadata)
      .forEach((item) => entries.push({ name: item.name, path: `public/public/${item.name}` }))

    const uniqueByPath = new Map()
    entries.forEach((entry) => {
      if (!uniqueByPath.has(entry.path)) {
        const { data: publicData } = supabase.storage
          .from('profile-images')
          .getPublicUrl(entry.path)

        uniqueByPath.set(entry.path, {
          name: entry.name,
          path: entry.path,
          publicUrl: publicData?.publicUrl || '',
        })
      }
    })

    setFiles(Array.from(uniqueByPath.values()))
    setStatus('Storage loaded.')
  }

  const uploadImage = async () => {
    if (!selectedFile) {
      setStatus('Select a file first.')
      return
    }

    setStatus('Uploading image...')
    const filePath = `public/${Date.now()}-${selectedFile.name}`
    const { error: uploadError } = await supabase.storage
      .from('profile-images')
      .upload(filePath, selectedFile)

    if (uploadError) {
      setStatus(`Upload error: ${uploadError.message}`)
      return
    }

    const { data: publicData } = supabase.storage
      .from('profile-images')
      .getPublicUrl(filePath)

    setImageUrl(publicData?.publicUrl || '')
    setStatus('Image uploaded.')
    listProfileImages()
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-gray-400">Signed in as {user?.email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-200 hover:bg-gray-800"
          >
            Sign out
          </button>
        </div>

        <div className="rounded-xl border border-gray-800 bg-gray-800/60 p-6">
          <h2 className="text-xl font-semibold">Supabase Database</h2>
          <p className="text-gray-400 mt-1">Insert and fetch rows from a students table.</p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Student name"
              className="rounded-lg border border-gray-700 bg-gray-900/60 px-3 py-2 text-sm text-gray-100"
            />
            <input
              type="email"
              value={studentEmail}
              onChange={(e) => setStudentEmail(e.target.value)}
              placeholder="Student email"
              className="rounded-lg border border-gray-700 bg-gray-900/60 px-3 py-2 text-sm text-gray-100"
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={createStudent}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500"
            >
              Save student
            </button>
            <button
              type="button"
              onClick={loadStudents}
              className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-200 hover:bg-gray-800"
            >
              Fetch students
            </button>
          </div>

          <div className="mt-4 space-y-2 text-sm">
            {students.map((row) => (
              <div key={row.id} className="rounded-lg bg-gray-800 px-3 py-2 text-gray-200">
                <div className="font-semibold">{row.name}</div>
                <div className="text-gray-400">{row.email}</div>
                {row.image ? (
                  <a
                    href={row.image}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 hover:text-blue-300"
                  >
                    View image
                  </a>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-800 bg-gray-800/60 p-6">
          <h2 className="text-xl font-semibold">Supabase Storage</h2>
          <p className="text-gray-400 mt-1">Upload to the profile-images bucket and list files.</p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <input
              id="profile-image"
              type="file"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="sr-only"
            />
            <label
              htmlFor="profile-image"
              className="cursor-pointer rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-200 hover:bg-gray-800"
            >
              Choose file
            </label>
            <span className="text-sm text-gray-400">
              {selectedFile ? selectedFile.name : 'No file selected'}
            </span>
            <button
              type="button"
              onClick={uploadImage}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-500"
            >
              Upload image
            </button>
            <button
              type="button"
              onClick={listProfileImages}
              className="rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-200 hover:bg-gray-800"
            >
              List images
            </button>
          </div>

          {imageUrl ? (
            <div className="mt-4 text-sm text-gray-300">
              Image URL set for next student: <span className="text-blue-400">{imageUrl}</span>
            </div>
          ) : null}

          <div className="mt-4 space-y-2 text-sm">
            {files.map((file) => (
              <div key={file.name} className="flex items-center gap-3 rounded-lg bg-gray-800 px-3 py-2 text-gray-200">
                {file.publicUrl ? (
                  <img
                    src={file.publicUrl}
                    alt={file.name}
                    className="h-10 w-10 rounded object-cover"
                  />
                ) : null}
                <span>{file.name}</span>
              </div>
            ))}
          </div>
        </div>

        {status ? (
          <div className="rounded-lg border border-gray-800 bg-gray-800/60 px-4 py-3 text-sm text-gray-300">
            {status}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default Dashboard
