import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Client } from 'colyseus.js';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import FishTank from './models/FishTank';
import './styles/App.css';

const SERVER_URL = 'ws://fish.burn.world:2567';

const parseTankIdFromPath = (pathname) => {
  const match = pathname.match(/^\/tank\/([^/]+)$/);
  return match ? decodeURIComponent(match[1]) : null;
};

function App() {
  const [fishes, setFishes] = useState({});
  const [peicesOfFood, setFood] = useState({});
  const [publicTanks, setPublicTanks] = useState([]);
  const [tankName, setTankName] = useState('');
  const [activeTankId, setActiveTankId] = useState(parseTankIdFromPath(window.location.pathname));

  const clientRef = useRef(null);
  const lobbyRef = useRef(null);
  const fishRoomRef = useRef(null);

  const refreshPublicTanks = useCallback(() => {
    if (lobbyRef.current) {
      lobbyRef.current.send('list_public_tanks');
    }
  }, []);

  const pushTankRoute = useCallback((tankId) => {
    const url = tankId ? `/tank/${encodeURIComponent(tankId)}` : '/';
    window.history.pushState({}, '', url);
    setActiveTankId(tankId || null);
  }, []);

  const joinTank = useCallback(async (tankId) => {
    if (!lobbyRef.current || !clientRef.current || !tankId) return;

    lobbyRef.current.send('join_tank', { tankId });
  }, []);

  const createTank = useCallback(() => {
    if (!lobbyRef.current) return;

    const trimmedName = tankName.trim();
    lobbyRef.current.send('create_tank', {
      displayName: trimmedName || `Tank ${Date.now()}`,
      isPublic: true,
    });

    setTankName('');
  }, [tankName]);

  useEffect(() => {
    const handlePopState = () => {
      const routeTankId = parseTankIdFromPath(window.location.pathname);
      setActiveTankId(routeTankId);
      if (routeTankId) {
        joinTank(routeTankId);
      }
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [joinTank]);

  useEffect(() => {
    const connect = async () => {
      try {
        const client = new Client(SERVER_URL);
        clientRef.current = client;

        const lobbyRoom = await client.joinOrCreate('tank_lobby');
        lobbyRef.current = lobbyRoom;

        lobbyRoom.onMessage('public_tanks', ({ tanks }) => {
          setPublicTanks(tanks || []);
        });

        lobbyRoom.onMessage('tank_created', ({ success, tank, error }) => {
          if (!success) {
            console.error('Failed to create tank:', error);
            return;
          }

          refreshPublicTanks();
          joinTank(tank.tankId);
        });

        lobbyRoom.onMessage('tank_joined', async ({ success, reservation, tank, error }) => {
          if (!success) {
            console.error('Failed to join tank:', error);
            return;
          }

          try {
            if (fishRoomRef.current) {
              await fishRoomRef.current.leave();
            }

            const fishRoom = await client.consumeSeatReservation(reservation);
            fishRoomRef.current = fishRoom;
            window.room = fishRoom;

            fishRoom.onStateChange((state) => {
              const fishesData = {};
              state.fishes.forEach((fish, key) => {
                fishesData[key] = fish.toJSON();
              });
              setFishes(fishesData);

              const foodData = {};
              state.peicesOfFood.forEach((food, key) => {
                foodData[key] = food.toJSON();
              });
              setFood(foodData);
            });

            pushTankRoute(tank.tankId);
            refreshPublicTanks();
          } catch (joinError) {
            console.error('Failed to consume tank seat reservation:', joinError);
          }
        });

        refreshPublicTanks();

        const routeTankId = parseTankIdFromPath(window.location.pathname);
        if (routeTankId) {
          joinTank(routeTankId);
        }
      } catch (error) {
        console.error('Failed to connect to lobby:', error);
      }
    };

    connect();

    return () => {
      if (fishRoomRef.current) {
        fishRoomRef.current.leave();
      }

      if (lobbyRef.current) {
        lobbyRef.current.leave();
      }
    };
  }, [joinTank, pushTankRoute, refreshPublicTanks]);

  const handleAddFood = () => {
    if (fishRoomRef.current) {
      fishRoomRef.current.send('add_food');
    }
  };

  const activeTank = useMemo(
    () => publicTanks.find((tank) => tank.tankId === activeTankId) || null,
    [publicTanks, activeTankId],
  );

  return (
    <div className="App">
      <div style={{ position: 'absolute', zIndex: 2, top: 12, left: 12, textAlign: 'left' }}>
        <button onClick={handleAddFood} disabled={!activeTankId}>Drop Food</button>

        <div style={{ marginTop: 12 }}>
          <input
            value={tankName}
            onChange={(event) => setTankName(event.target.value)}
            placeholder="New tank name"
          />
          <button onClick={createTank} style={{ marginLeft: 8 }}>Create Tank</button>
          <button onClick={refreshPublicTanks} style={{ marginLeft: 8 }}>Refresh</button>
        </div>

        <div style={{ marginTop: 12, maxHeight: 180, overflowY: 'auto' }}>
          {publicTanks.map((tank) => (
            <div key={tank.tankId} style={{ marginBottom: 8 }}>
              <button onClick={() => joinTank(tank.tankId)}>
                Join {tank.displayName} ({tank.currentViewers} viewers)
              </button>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 8 }}>
          Active tank: {activeTank ? `${activeTank.displayName} (${activeTank.tankId})` : 'None'}
        </div>
      </div>

      <Canvas camera={{ position: [0, 0, 15], fov: 50 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[0, 10, 5]} intensity={1} />
        <FishTank
          fishes={Object.values(fishes)}
          peicesOfFood={Object.values(peicesOfFood)}
        />
        <OrbitControls />
      </Canvas>
    </div>
  );
}

export default App;
