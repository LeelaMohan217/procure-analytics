import { useState } from 'react'
import { Link } from 'react-router'
import Navbar from '../components/Navbar.jsx'
import { projects, statusStyles } from '../data/projects.js'
import { user } from '../data/user.js'

function greeting(name) {
  const hour = new Date().getHours()
  if (hour >= 6 && hour < 12) return `Early start, ${name}. Let's see what's new.`
  if (hour >= 12 && hour < 16) return `Hope lunch was good, ${name}.`
  if (hour >= 16 && hour < 21) return `Almost done for the day, ${name}.`
  if (hour >= 21) return `Still up, ${name}? Let's keep it quick.`
  return `Past midnight, ${name}. Don't forget to rest.`
}

export default function Home() {
  const [message] = useState(() => greeting(user.name.split(' ')[0]))

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl px-6 py-10 sm:px-12 lg:px-28">
        <h1 className="text-base font-medium text-slate-700">{message}</h1>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map(({ name, icon: Icon, status, path, description }) => {
            const content = (
              <>
                <div className="flex items-center justify-between">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="size-4.5" />
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ${statusStyles[status]}`}
                  >
                    {status === 'Live' && <span className="size-1.5 rounded-full bg-emerald-500" />}
                    {status}
                  </span>
                </div>
                <div>
                  <h2 className="text-base font-medium text-slate-900">{name}</h2>
                  <p className="mt-1 text-xs text-slate-500">{description}</p>
                </div>
              </>
            )
            const card =
              'relative flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500'

            if (path) {
              return (
                <Link
                  key={name}
                  to={path}
                  className={`${card} hover:border-indigo-300`}
                >
                  {content}
                </Link>
              )
            }

            return (
              <div key={name} tabIndex={0} aria-disabled="true" className={`group ${card} cursor-default`}>
                {content}
                <span
                  role="tooltip"
                  className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  We haven't started this project yet.
                </span>
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
