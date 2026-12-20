import React from 'react';
import { BarChart3, Users, BadgeCheck } from 'lucide-react';
import Avatar from './Avatar';
import { formatRelativeTime } from '../utils/format';

/**
 * Clean single sidebar containing Account/Profile, Community Stats, and Newest Members.
 * Clicking any member filters the public feed to their posts.
 */
export default function SidebarRight({
  user,
  stats,
  recentMembers,
  onOpenAuth,
  onViewMyPosts,
  onFilterByUser,
}) {
  return (
    <aside className="sidebar-right">
      <div className="sidebar-sticky">
        <div className="card sidebar-card">
          {user ? (
            <>
              <div className="profile-mini-top">
                <Avatar name={user.username} color={user.avatarColor} size="lg" />
                <div className="profile-mini-meta">
                  <h3 className="profile-name">{user.username}</h3>
                  <p className="profile-handle">{user.email}</p>
                </div>
              </div>
              {user.bio && <p className="profile-bio">{user.bio}</p>}
              <div className="profile-status-row">
                <span className="profile-badge">
                  <BadgeCheck size={13} />
                  Member
                </span>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={onViewMyPosts}
                >
                  My Posts
                </button>
              </div>
            </>
          ) : (
            <>
              <h3 className="profile-name" style={{ marginBottom: 6 }}>
                Join SocialPlanet
              </h3>
              <p className="profile-bio">
                Sign up in seconds to post text or photos, like, and comment with everyone.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-full btn-sm"
                onClick={() => onOpenAuth('signup')}
              >
                Create Account
              </button>
            </>
          )}
        </div>

        <div className="card sidebar-card">
          <h3 className="sidebar-title">
            <BarChart3 size={16} color="#1A6BFF" />
            Community
          </h3>
          <div className="stats-row">
            <div className="stat-tile">
              <div className="stat-value blue">{stats.totalPosts}</div>
              <div className="stat-label">Posts</div>
            </div>
            <div className="stat-tile">
              <div className="stat-value green">{stats.totalUsers}</div>
              <div className="stat-label">Users</div>
            </div>
            <div className="stat-tile">
              <div className="stat-value rose">{stats.totalLikes}</div>
              <div className="stat-label">Likes</div>
            </div>
          </div>
        </div>

        <div className="card sidebar-card">
          <h3 className="sidebar-title">
            <Users size={16} color="#10B981" />
            Members
          </h3>
          {recentMembers.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13, color: '#64748B' }}>
              No members yet.
            </p>
          ) : (
            <div className="member-list">
              {recentMembers.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  className="member-row"
                  onClick={() => onFilterByUser(member.username)}
                  title={`See posts by @${member.username}`}
                >
                  <Avatar name={member.username} color={member.avatarColor} size="sm" />
                  <div className="member-info">
                    <div className="member-name">@{member.username}</div>
                    <div className="member-joined">
                      Joined {formatRelativeTime(member.createdAt)}
                    </div>
                  </div>
                  <span className="member-dot" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
